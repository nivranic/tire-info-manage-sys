"""User-owned vehicle records must never become official fitment facts."""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event, select, text

from tire_api.db import GarageRevision, GarageVehicle, Snapshot, TireVariant
from tire_api.main import create_app
from tire_api.vehicles import VehicleSnapshot, register_vehicle_routes
from test_core import FixtureRegistry, VARIANT, count, live, setup, success
from test_lifecycle import request_for
from test_vehicles import FixtureVehicleAdapter

PROFILE = {'nickname': '合成车库车辆', 'manufacturer': 'TEST', 'model': 'Synthetic Car',
           'model_year': None, 'generation': None, 'trim': None, 'wheel_option': None,
           'optional_wheels': [], 'front': {'size': '245/40R20', 'current_variant_id': None},
           'rear': {'size': '265/40ZR20', 'current_variant_id': None}}


def create(client, **fields):
    response = client.post('/v1/garage', json={**PROFILE, **fields})
    assert response.status_code == 201, response.text
    return response.json()


def test_garage_account_scope_covers_lists_writes_history_and_login_rotation(setup):
    from admin_support import ADMIN_PASSWORD
    from test_auth_accounts import PASSWORD, login, register
    client, _, _ = setup
    owner = client.get('/v1/auth/me').json()['user']
    car = create(client)
    other = TestClient(client.app)
    assert register(other, username='other_garage_owner').status_code == 200
    listing = other.get('/v1/garage').json()
    assert listing['items'] == [] and listing['total'] == 0 and listing['scope'] == 'actor'
    path = '/v1/garage/' + car['id']
    assert other.get(path, params={'mode': 'history'}).status_code == 404
    for endpoint, payload in [('', {'expected_revision': 1, 'profile': car['profile']}),
            ('/tires', {'expected_revision': 1, 'axle': 'front', 'variant_id': None}),
            ('/state', {'expected_revision': 1, 'action': 'archive'})]:
        method = other.put if not endpoint else other.post
        assert method(path + endpoint, json=payload).status_code == 404
    second = TestClient(client.app)
    assert login(second, owner['username'], ADMIN_PASSWORD).status_code == 200
    assert second.get(path, params={'mode': 'history'}).status_code == 200
    assert second.put(path, json={'expected_revision': 1, 'profile': {**car['profile'], 'nickname': 'Owner revision'}}).status_code == 200
    assert client.post('/v1/auth/logout').status_code == 200
    assert login(client, 'other_garage_owner', PASSWORD).status_code == 200
    assert client.get('/v1/garage').json()['total'] == 0
    assert login(client, owner['username'], ADMIN_PASSWORD).status_code == 200
    restored = client.get(path, params={'mode': 'history'}).json()
    assert restored['revision'] == 2 and restored['history'][-1]['profile'] == car['profile']


def test_garage_create_edit_archive_restore_is_append_only_and_does_not_fetch(setup):
    client, registry, database = setup
    created = create(client)
    vehicle_id = created['id']
    assert created['basis'] == 'user_entry' and created['revision'] == 1
    assert created['profile']['model_year'] is None and not created['fitment_reference']
    assert created['current_tires'] == {'front': None, 'rear': None}
    edited = client.put('/v1/garage/' + vehicle_id, json={'expected_revision': 1,
        'profile': {**created['profile'], 'nickname': '新名称', 'optional_wheels': ['测试 20 英寸', '测试 21 英寸']}})
    assert edited.status_code == 200 and edited.json()['revision'] == 2
    assert client.put('/v1/garage/' + vehicle_id, json={'expected_revision': 1, 'profile': PROFILE}).status_code == 409
    archived = client.post(f'/v1/garage/{vehicle_id}/state', json={'expected_revision': 2, 'action': 'archive'}).json()
    assert archived['archived'] and archived['revision'] == 3
    assert client.get('/v1/garage').json()['items'] == []
    assert client.get('/v1/garage?archived=true').json()['items'][0]['id'] == vehicle_id
    assert client.put('/v1/garage/' + vehicle_id, json={'expected_revision': 3, 'profile': PROFILE}).status_code == 409
    restored = client.post(f'/v1/garage/{vehicle_id}/state', json={'expected_revision': 3, 'action': 'restore'}).json()
    assert not restored['archived'] and restored['revision'] == 4
    assert client.get('/v1/garage/' + vehicle_id).status_code == 422
    history = client.get(f'/v1/garage/{vehicle_id}?mode=history').json()['history']
    assert [row['operation'] for row in history] == ['restore', 'archive', 'update', 'create']
    assert history[-1]['profile']['nickname'] == PROFILE['nickname']
    assert registry.calls == [] and count(database, Snapshot) == count(database, TireVariant) == 0
    with database.sessions() as db:
        row = db.scalar(select(GarageRevision))
        row.profile = {**row.profile, 'nickname': 'erase history'}
        with pytest.raises(ValueError, match='只能追加'): db.commit()
        db.rollback()
        db.delete(db.scalar(select(GarageVehicle)))
        with pytest.raises(ValueError, match='只能追加'): db.commit()


def test_legacy_shared_garage_keeps_creator_and_original_revisions_on_anonymous_claim(setup):
    from test_auth_accounts import PASSWORD, login, register
    client, _, database = setup
    creator = TestClient(client.app)
    car = create(creator)
    editor = TestClient(client.app)
    editor.get('/health')
    with database.sessions() as db:
        db.add(GarageRevision(vehicle_id=car['id'], revision=2, operation='edit',
            archived=False, profile={**car['profile'], 'nickname': 'Legacy shared edit'},
            basis='user_entry', fitment_reference=None,
            actor_session_id=editor.cookies['tire_local_session']))
        db.commit()
        original = db.execute(text('SELECT * FROM garage_revisions ORDER BY id')).all()
    path = '/v1/garage/' + car['id']
    assert creator.get(path, params={'mode': 'history'}).json()['revision'] == 2
    assert editor.get(path, params={'mode': 'history'}).status_code == 404
    assert register(creator, username='claimed_garage_owner').status_code == 200
    assert creator.get(path, params={'mode': 'history'}).json()['profile']['nickname'] == 'Legacy shared edit'
    assert creator.post('/v1/auth/logout').status_code == 200
    assert creator.get('/v1/garage').json()['total'] == 0
    assert login(creator, 'claimed_garage_owner', PASSWORD).status_code == 200
    assert creator.get('/v1/garage').json()['total'] == 1
    assert editor.post(path + '/state', json={'expected_revision': 2, 'action': 'archive'}).status_code == 404
    with database.sessions() as db:
        assert db.execute(text('SELECT * FROM garage_revisions ORDER BY id')).all() == original


def test_personal_garage_survives_owner_session_and_restart(tmp_path):
    url = f"sqlite:///{(tmp_path/'persistent-garage.db').as_posix()}"
    with TestClient(create_app(url, FixtureRegistry())) as first:
        created = create(first)
        cookies = dict(first.cookies)
    app = create_app(url, FixtureRegistry())
    with TestClient(app, cookies=cookies) as second:
        response = second.get('/v1/garage').json()
        assert response['scope'] == 'actor' and response['items'][0]['id'] == created['id']
        assert TestClient(app).get('/v1/garage').json()['total'] == 0


def test_current_tires_have_exact_axle_sizes_and_revocation_is_not_hidden(setup):
    client, _, database = setup
    tire = live(client).json()
    vid = tire['variants'][0]['id']
    car = create(client)
    path = f"/v1/garage/{car['id']}/tires"
    assert client.post(path, json={'expected_revision': 1, 'axle': 'front', 'variant_id': vid}).status_code == 422
    assigned = client.post(path, json={'expected_revision': 1, 'axle': 'rear', 'variant_id': vid}).json()
    assert assigned['revision'] == 2 and assigned['current_tires']['rear']['manufacturer_product_code'] == 'FIX-001'
    assert 'facts' not in assigned['current_tires']['rear']
    client.post(f'/v1/tire-variants/{vid}/lifecycle-events', json=request_for(tire))
    saved = client.get('/v1/garage').json()['items'][0]
    assert saved['current_tires']['rear']['lifecycle']['state'] == 'revoked'
    changed = client.put('/v1/garage/' + car['id'], json={'expected_revision': 2,
        'profile': {**saved['profile'], 'nickname': '保留旧轮胎记录'}})
    assert changed.status_code == 200
    other = create(client, front={'size': None, 'current_variant_id': None})
    assert client.post(f"/v1/garage/{other['id']}/tires", json={
        'expected_revision': 1, 'axle': 'front', 'variant_id': vid}).status_code == 422
    cleared = client.post(path, json={'expected_revision': 3, 'axle': 'rear', 'variant_id': None}).json()
    assert cleared['current_tires']['rear'] is None and cleared['profile']['rear']['size'] == '265/40ZR20'
    assert count(database, Snapshot) == 1


def test_unknown_axle_size_can_be_explicitly_filled_from_selected_sku(setup):
    client, _, _ = setup
    tire = live(client).json()['variants'][0]
    car = create(client, front={'size': None, 'current_variant_id': None})
    assigned = client.post(f"/v1/garage/{car['id']}/tires", json={
        'expected_revision': 1, 'axle': 'front', 'variant_id': tire['id']}).json()
    assert assigned['profile']['front']['size'] == tire['size']
    assert assigned['profile']['rear']['current_variant_id'] is None


def test_manual_hl_axle_requires_an_explicit_hl_sku(setup):
    client, registry, _ = setup
    registry.result = success(variants=[VARIANT, {**VARIANT, 'manufacturer_product_code': 'FIX-HL', 'hl': True}])
    regular, high_load = live(client).json()['variants']
    car = create(client, rear={'size': 'hl 265/40ZR20', 'current_variant_id': None})
    route = f"/v1/garage/{car['id']}/tires"
    assignment = {'expected_revision': 1, 'axle': 'rear'}

    assert client.post(route, json={**assignment, 'variant_id': regular['id']}).status_code == 422
    accepted = client.post(route, json={**assignment, 'variant_id': high_load['id']})
    assert accepted.status_code == 200
    assert accepted.json()['profile']['rear']['size'] == 'HL265/40ZR20'
    assert accepted.json()['current_tires']['rear']['hl'] is True


@pytest.mark.parametrize('change', [
    {'vin': 'not-collected'}, {'model_year': True}, {'model_year': 1899}, {'nickname': ' '},
    {'front': {'size': '20 inch'}}, {'optional_wheels': ['same', 'same']},
    {'front': {'current_variant_id': 'unknown'}}, {'fitment_reference': {'verified': True}},
])
def test_invalid_or_forged_personal_profiles_are_rejected(setup, change):
    client, _, database = setup
    assert client.post('/v1/garage', json={**PROFILE, **change}).status_code == 422
    assert count(database, GarageVehicle) == count(database, GarageRevision) == 0


def test_copy_fitment_retains_source_and_never_infers_oe_sku_or_year():
    adapter = FixtureVehicleAdapter()
    app = create_app('sqlite://', FixtureRegistry())
    register_vehicle_routes(app, adapter)
    with TestClient(app) as client:
        from tire_api.adapters import xiaomi
        response = client.post(f'/v1/vehicles/{xiaomi.CURRENT_ID}/live-fitments', json={'fallback_policy': 'never'}).json()
        fitment = next(row for row in response['fitments'] if row['availability'] == 'standard')
        snapshot_id = response['provenance'][0]['snapshot_id']
        car = client.post('/v1/garage/from-fitment', json={'snapshot_id': snapshot_id,
            'fitment_id': fitment['id'], 'nickname': '合成适配复制'}).json()
        assert car['basis'] == 'copied_fitment' and car['profile']['model_year'] is None
        assert car['profile']['front']['size'] == '245/40R20' and car['profile']['rear']['size'] == '265/40R20'
        assert all(value is None for value in car['current_tires'].values())
        assert car['fitment_reference']['raw_hash'] == response['provenance'][0]['raw_hash']
        unavailable = next(row for row in response['fitments'] if row['availability'] == 'unavailable')
        assert client.post('/v1/garage/from-fitment', json={'snapshot_id': snapshot_id,
            'fitment_id': unavailable['id'], 'nickname': '不可用配置'}).status_code == 422
        assert client.post('/v1/garage/from-fitment', json={'snapshot_id': 'unknown',
            'fitment_id': fitment['id'], 'nickname': '未验证快照'}).status_code == 422
        changed = client.put('/v1/garage/' + car['id'], json={'expected_revision': 1,
            'profile': {**car['profile'], 'model_year': 2025}}).json()
        assert changed['basis'] == 'user_entry' and changed['fitment_reference'] == car['fitment_reference']
        assert count(app.state.database, VehicleSnapshot) == 1
        assert len(adapter.calls) == 1  # Copy/edit did not query the official source.


def test_garage_pagination_noop_and_failed_query_do_not_inject_local_data(setup):
    client, registry, database = setup
    first = create(client)
    second = create(client, nickname='第二辆合成车')
    page = client.get('/v1/garage?offset=1').json()
    assert page['total'] == 2 and len(page['items']) == 1 and page['items'][0]['id'] == first['id']
    assert client.put('/v1/garage/' + first['id'], json={'expected_revision': 1, 'profile': first['profile']}).json()['revision'] == 1
    assert count(database, GarageRevision) == 2
    registry.result = {'status': 'unavailable', 'reason': 'synthetic_outage'}
    statements = []
    def record(_conn, _cursor, sql, *_): statements.append(sql.lower())
    event.listen(database.engine, 'before_cursor_execute', record)
    try:
        response = live(client).json()
    finally:
        event.remove(database.engine, 'before_cursor_execute', record)
    assert response['data_state'] == 'consent_required' and response['variants'] == []
    assert all('garage_' not in sql for sql in statements)


def test_copy_preserves_selected_trim_year_instead_of_guessing_from_generation():
    from tire_api.adapters import xiaomi
    adapter = FixtureVehicleAdapter()
    for trim in adapter.result['payload']['trims']:
        trim['model_year'] = 2025
    app = create_app('sqlite://', FixtureRegistry())
    register_vehicle_routes(app, adapter)
    with TestClient(app) as client:
        response = client.post(f'/v1/vehicles/{xiaomi.CURRENT_ID}/live-fitments', json={'fallback_policy': 'never'}).json()
        fitment = next(row for row in response['fitments'] if row['availability'] == 'standard')
        car = client.post('/v1/garage/from-fitment', json={'snapshot_id': response['provenance'][0]['snapshot_id'],
            'fitment_id': fitment['id'], 'nickname': '合成年款核验'}).json()
        assert response['vehicle']['model_year'] is None
        assert car['profile']['model_year'] == 2025


def test_concurrent_garage_edit_has_one_winner(tmp_path):
    url = f"sqlite:///{(tmp_path/'garage-race.db').as_posix()}"
    app = create_app(url, FixtureRegistry())
    with TestClient(app) as client:
        car = create(client)
        cookies = dict(client.cookies)
        barrier = Barrier(2)
        def update(nickname):
            with TestClient(app, cookies=cookies) as actor:
                barrier.wait(timeout=5)
                return actor.put('/v1/garage/' + car['id'], json={
                    'expected_revision': 1, 'profile': {**car['profile'], 'nickname': nickname}}).status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            assert sorted(pool.map(update, ['第一份修改', '第二份修改'])) == [200, 409]
