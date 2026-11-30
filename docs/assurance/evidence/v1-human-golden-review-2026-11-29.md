# 胎迹 V1 首批真人 Golden 复核包

截至 2026-11-29，共登记 **6 组真实候选**。其中 3 组原件可在本机重开，横滨和 Dunlop 已用新捕获取得工程证据，Toyo 沿用历史回执且补采许可待核。另有 3 项受控反例。真人复核完成 **0／6**，经真人审核并与候选输出核对的真实 SKU 配对为 **0**，`wrong_merge_count=null`，发布状态为 `inconclusive`。[原始发布标准](../../requirements/2026-09-26-tire-intelligence-original.md) · [本机候选验收](v1-local-candidate-2026-11-29.md)

## 真实候选

| 编号／地区 | 待复核字段与定位 | 材料状态 |
| --- | --- | --- |
| G01 中国，首代 SU7 Max | PDF 印刷页 3，Max 栏 W4「20英寸运动轮毂」。选配，前轴 `245/40R20`、后轴 `265/40R20`，系列为米其林 Pilot Sport EV。年款、具体料号、胎侧 OE 标记和载重／速度未声明。顺带对照 W3 的前后同宽，以及 W5 的 P ZERO 系列及后轴 `265/35R21`。 | 原件可重开。[首代 PDF 合同](../../plans/2026-10-19-official-vehicle-pdf-contract.md) · [官方 PDF](https://s1.xiaomiev.com/activity-outer-assets/0328/env/SU7%E5%8F%82%E6%95%B0%E9%85%8D%E7%BD%AE%E8%A1%A8.pdf) |
| G02 美国，倍耐力 P ZERO (PZ4) | 原件中 `NextFlight.mainProps.sizeList.ipcodes[2]` 和 `[3]`。两行同为 `265/40R21`、`105H`、XL、`MO-S`、ELECT、PNCS。逐行核对 `id`／`ean_code` 分别为 `3791000`／`8019227379105` 与 `3973300`／`8019227397338`。预期对照为一对不同 SKU，另记录原文对 HL 的声明状态。 | 原件和传输回执可重开。[官方尺寸页](https://www.pirelli.com/tires/en-us/car/catalog/product/new-p-zero/265_40-r21) |
| G03 美国，Toyo Proxes Sport A/S | 历史 `PXAS` JSON 按 `data.tires[].product_code` 定位 `214600` 和 `223600`，对应 `tire_size` 为 `245/35R20` 与 `HL245/35R20`。前者 HL 未声明，后者分别以 `tire_size` 与 `load_range_pr` 支持 HL 和 XL。历史 87 行中 12 行标 HL。 | 历史捕获已清理。本批复核了官网条款与规格入口，自动补采待用途许可。[工程回执](toyo-hl-2026-11-29.md) · [官方规格](https://www.toyotires.com/tire/pattern/specs/PXAS) |
| G04 欧洲，横滨 ADVAN Sport V107 | 本批 6 表、114 行、3 行 HL。下表给出真实 HL 行、原始尺寸、载重／速度、XL／RF 合并标记、OE 说明与厂家给出的 EPREL ID。 | 已验证本批直连原件及生产 Parser 投影。欧委会公开详情逐项对照 3／3，正式 API 与真人复核待验。临时捕获按产物要求清理。[历史回执](yokohama-eu-source-2026-11-14.md) · [官方规格](https://www.yokohama.eu/tyres/advan-sport-v107/) |
| G05 波兰格但斯克理工大学，2017 滚阻论文 | PDF 第 4 页、印刷页 65、表 2 核对已选录两胎、11 类路面、22 条成绩及 50 km/h 例外。对照表 1 的四胎范围及各胎尺寸。原名次与无法证明的具体商品 SKU 留空，试验地点按原文记录。 | 原件可重开。成绩和场次可以独立复核，精确 SKU 链接保持未知。[字面量和出处](../../../packages/domain-types/fixtures/professional-test-pdf-v1/README.md) |
| G06 欧洲，Dunlop SPORT MAXX RT2 | 新捕获中 `sizes[40]` 与 `sizes[41]` 同为 `235/55R19`，分别是 `543000`／`101Y` 与 `544985`／`105Y XL`。两条料号、GTIN、载重标记和标签分别复核。 | R7 正常查询保留两个独立 SKU，EPREL 两条公开详情已核对。按本次记录复核新版本原件。[Dunlop 新回执](#dunlop-新来源版本与-eprel-独立核对) |

### 本机原件与冻结摘要

| 样本 | 仓库内相对路径 | 字节数与 SHA-256 |
| --- | --- | --- |
| G01 | `.artifacts/r81-source-and-regression-1e21a0bd37e447c39c7b934ead5a299f/xiaomi-first-generation-2.pdf` | 3,240,150 · `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f` |
| G02 | `.artifacts/pirelli/research/round31-us-pz4-265-40-r21.body`（同名 `.http.json` 为传输回执） | 598,355 · `62ad2512ebde4a05e1089292f937896adec758c8814ee261825a7343003542bd` |
| G05 | `.artifacts/real-crr2017-20261115-r6/original.pdf` | 2,413,872 · `85d6850a21e912d345b9eda8b9ce18564a76a020ed2e4c2a201a15a9bd616a91` |

三份文件的字节数和摘要已核对。G02 的两条料号与 GTIN 已从原件 JSON 字面量再次定位。Dunlop 历史原件缺失，原有字面量留作待查记录。[原件保全清单](../../../AGENTS.md#私有材料禁删不按可重建产物处理) · [Dunlop 记录](professional-tire-identity-2026-11-15.md)

### Toyo 条款复核

2026-11-29 11:19:27 +08:00，美国 Proxes Sport A/S 官方产品页 HTTP 200，正文仍指向 `/tire/pattern/specs/PXAS`。同日 11:20:43 +08:00 官网使用条款 HTTP 200，131,079 B，SHA-256 `1f7bfd6a8a963569d075fd45cb29be0a061dc291b139d6f32e3da1fbcf3f65ab`。条款禁止自动收集，遵从 robots 的例外仅面向公共搜索引擎公开索引。该例外的用途范围排除归档。本批规格 JSON 抓取次数为 0。旧捕获的 67,424 B、SHA-256 `ce946883a8d2426491b936e3eecce3308c8bbc9589c8b6c66ceb454ec3327112` 仍是历史证据，准确行号须按获准原件核实。[产品页](https://www.toyotires.com/product/proxes-sport-as/) · [使用条款](https://www.toyotires.com/terms-of-use/) · [历史捕获](toyo-hl-2026-11-29.md)

### 横滨本批捕获与 HL 查询复现

2026-11-29 11:20:03 +08:00，使用生产 HTTPS 传输直连官网，robots HTTP 200 且允许规格页目标。规格页 HTTP 200、`text/html`，1,056,463 B，SHA-256 `a882a88bb06abb66635927753fa955ce341ec3bdd53b9e2029d729a2dc1e7141`。这是新字节版本。2026-11-14 的 1,056,050 B 和摘要 `08c163d5d8917a583ba7cd54a9b6278b7d1be59688664f970c79a988e216ff25` 继续绑定历史页。本批使用 `yokohama-eu-v107-tables@1.0.0` 重放全部规格。复核人按来源政策从同一 URL 获取新响应并登记当次摘要。欧洲公开条款为销售及交付 GTC，再分发用途仍待核。[规格页](https://www.yokohama.eu/tyres/advan-sport-v107/) · [robots](https://www.yokohama.eu/robots.txt) · [条款](https://www.yokohama.eu/terms-conditions/)

| `(//table)[表]/tbody/tr[行]` | `td[2]` 原始尺寸／载重速度 | `td[3]`／`td[4]` | `td[10]` 厂家列的 EPREL ID | 普通／HL 查询返回数 |
| --- | --- | --- | --- | --- |
| 表 4，行 14 | `HL295/30ZR21 (105Y)` | `XL/RF`／`-` | `2252224` | 2／0 |
| 表 6，行 2 | `HL275/35R23 (108Y)` | `XL/RF`／`BMW` | `1477465` | 1／0 |
| 表 6，行 3 | `HL315/30R23 (111Y)` | `XL/RF`／`BMW` | `1477466` | 1／0 |

三行的规格投影均为 `hl=true`，尺寸保留 R／ZR。独立 XL、缺气保用、胎侧 OE、厂商料号均保留未知。当前 Parser 基础尺寸查询保留请求的 `HL`，再与去前缀的存储几何作相等比较，导致三组带前缀查询均返回空。最小修法是复用领域 `matches_size`，保留在线 R／ZR 兼容，并把行的显式 HL 传给匹配器。隔离副本对相同原件复验，投影 114 行完全一致，三组普通查询及 R／ZR 互换保持原数量，三组带 HL 查询及其 R／ZR 互换各命中对应一行，另一个未明示 HL 的尺寸返回空。隔离复验回执为 721 B，SHA-256 `76fc7f0afa534de1100351c56401fc20ea8374f9cf7ad2f1974903d5ca39505d`。仓库 Parser 仍待独立修订与受管验证。[Parser](../../../apps/api/tire_api/adapters/yokohama.py#L190) · [尺寸匹配合同](../../../apps/api/tire_api/domain.py#L47)

### EPREL 公开轮胎详情独立对照

2026-11-29 在独立 Chromium 浏览器上下文打开 G04 的三个官方 QR 链接。三个链接直连均返回 301 至同编号的欧委会轮胎详情。页面实际显示以下值，三行的 HL 尺寸、载重指数、速度级别与横滨规格表逐项一致。来源均为欧委会 EPREL 公开详情的 General Information，型号识别码位于该区块上方，上市及修正日期位于 Additional Information。

| EPREL 注册号 | 轮胎类型识别码 | 尺寸／载重／速度 | 载重版本 | 能效／湿地／外噪 | 上市／供应商修正 | 公开详情 |
| --- | --- | --- | --- | --- | --- | --- |
| `2252224` | `R9588` | `HL295/30ZR21`／`105`／`Y` | `XL` | `D`／`A`／`73 dB B` | `2024-12-12`／未显示 | [EPREL](https://eprel.ec.europa.eu/qr/2252224) |
| `1477465` | `R9430` | `HL275/35R23`／`108`／`Y` | `XL` | `D`／`A`／`70 dB A` | `2023-02-21`／`2024-09-04` | [EPREL](https://eprel.ec.europa.eu/qr/1477465) |
| `1477466` | `R9431` | `HL315/30R23`／`111`／`Y` | `XL` | `D`／`A`／`71 dB A` | `2023-02-21`／`2024-09-04` | [EPREL](https://eprel.ec.europa.eu/qr/1477466) |

三条记录的 `OEM mark` 均显示 `-`。其中两个规格的厂家表列出 `BMW`，EPREL 的 Additional details 显示 `V107 *`。记录两边的原值和出处，精确胎侧 OE 仍留空。页面中的类型识别码绑定各自 EPREL 记录，作为独立身份线索供审核。厂家表的 `XL/RF` 仍按厂家原文保存，EPREL 的 `XL` 可独立证明该记录的载重版本。公开页面列出标签与产品信息表入口。标签 SVG 直连三次均返回 403，本次只验了可见详情字段。

正式 API 字段对照以注册号映射 `eprel_id`、尺寸映射 `size` 和显式 `hl`、载重与速度映射 `load_index` 和 `speed_rating`、明确载重版本映射 `xl`、燃效与湿地及噪声映射现有 `eu_fuel_class`、`eu_wet_grip`、`eu_external_noise_db`、`eu_noise_class` 为起点。产品类型识别码独立保留并待审核是否能与厂商代码关联。应用中的权威投影已为四项标签参数和 `eprel_id` 登记监管优先。正式 API 的字段路径、可选字段、响应版本及材料读取范围仍需对正式合同和授权响应逐项确认。[字段权威规则](../../../apps/api/tire_api/field_authority.py) · [标签法规及公开字段](https://eur-lex.europa.eu/eli/reg/2020/740/oj/eng)

欧委会申请页要求用 API Key 搜索和读取产品。点击其 Public API documentation 后进入 EC Extranet Wiki 登录页。待取得正式访问后，以本表三条 ID 和已显示的供应商修正日期核对结构化响应、来源署名、证据绑定和数据更正处理。此次公开观察未发起受授权 API 请求。[Key 申请说明](https://eprel.ec.europa.eu/screen/requestpublicapikey) · [API 条款](https://ec.europa.eu/assets/move-ener/eprel/EPREL%20Public/Public%20API%20Term%20and%20Conditions/API_TERMS_AND_CONDITIONS_EN.pdf)

### Dunlop 新来源版本与 EPREL 独立核对

2026-11-29 香港时间 17:55，R7 更正目录在隔离 SQLite 使用正常 `POST /v1/sources/dunlop-eu/live-query`，明确选择 `SPORT MAXX RT2` 和 `235/55R19`，拒绝回退。R7 走注册传输直连，独立探查确认 robots 允许目标。接口 HTTP 200、`live`，返回两个独立 SKU，耗时 11.500 秒。Windows 隔离 Parser `dunlop-eu-rt2-transfer-state@1.0.0` 耗时 4,125 毫秒，退出 0 并回收。用正常证据入口重开为 HTTP 200，原件、响应与原件库摘要一致。该样本只提供本机在线时延观察，正式 P95 待取样。[官方产品页](https://www.dunloptyres.com/en/tyres/sport-maxx-rt2) · [官方 robots](https://www.dunloptyres.com/robots.txt)

新原件 640,633 B，SHA-256 `1ad64ffafefa1ad837f3e7ef5c40c0d07a8d61c0b57975b65612e66a1535a6cb`，整页解析得到 105 条规格。定位使用 `script#ng-state` 中与固定产品接口匹配的 `863d5a375e33bf106a88fa26da09f70a401df28c761a0bea94c0e8b408c23f56` 键，将其 `b` 字段解码后查看下表。应用正常投影与重放的地区、尺寸、载重、速度和 XL 一致。

| 位置／厂家料号 | 厂家 GTIN | 厂家载重标记 | EPREL 公开类型与载重版本 | 能效／湿地／外噪 |
| --- | --- | --- | --- | --- |
| `sizes[40]`，`543000` | `5452000703941` | `101Y`，独立 XL 未声明 | `543000`，`101Y`，SL。[EPREL 612625](https://eprel.ec.europa.eu/qr/612625) | C／A／71 dB B |
| `sizes[41]`，`544985` | `5452000725776` | `105Y XL` | `544985`，`105Y`，XL。[EPREL 612638](https://eprel.ec.europa.eu/qr/612638) | B／A／71 dB B |

两份公开详情分别核对类型识别码和 General Information。尺寸、载重指数、速度级别和四项标签指标与厂家页一致。两条均于 2021-05-01 上市，公开页记录供应商于 2026-01-16 修正。监管端的 SL 保留为独立观察，厂家 `543000` 的 XL 仍按页面记录为未知。两边的精确 OE 及 HL 未取得新增正面证据。正式接口鉴权、GTIN 的监管独立证明和真人裁定待补。

厂家页链接的条款适用于商家供货与服务，法律声明将网页产品信息限定为一般信息。本轮公开页面读取限于本机研究，发布、专业复用与再分发许可仍待核。本次回执 5,395 B，SHA-256 `2b05db6c35708b5d73fe651db6d0a1504558c73fb4575d84f1ba9bce342d1bb0`。旧冻结页面的 520,023 B 与原摘要继续关联历史记录。[厂家条款](https://www.dunloptyres.com/en/terms-and-conditions) · [法律声明](https://www.dunloptyres.com/en/imprint) · [历史原件状态](professional-tire-identity-2026-11-15.md)

回执归档后已关闭 EPREL 两个查阅页，清理本轮独立槽的 212 个文件，共 8,398,972 B。复核时按同一官网入口重新取样并记录当次摘要。

## 受控反例

| 编号 | 输入与预期 |
| --- | --- |
| C01 | 同一候选制造商代码伴随证据中的明确身份冲突，保留两侧冲突依据，阻止精确 SKU 自动绑定。[冻结冲突案例](../../../packages/domain-types/fixtures/professional-test-bridge-v1/cases/synthetic-identity-conflict.json) |
| C02 | 在高级尺寸等值筛选中受控加入 HL 缺失、显式为假和来源冲突。几何匹配且显式 HL 为真才命中。缺失和冲突为不确定，明确几何不符或 HL 为假则排除。[查询筛选回归](../../../apps/api/tests/test_query_filters.py) |
| C03 | 受控向中国首代 SU7 后轴 `265/40R20` 关联一条同几何的美国 SKU，且缺少指向该料号的车型证据。保持精确 OE 绑定未知，并保留两条记录的原地区。 |

### R8 工程观察

C01 和 C02 在 R8 的独立受管批次中通过，结果为 2／0／0／0，runner／pytest 退出码 0／0。C01 经正常私有 HTTP 流程回放冻结冲突案例，核对预期的拒绝绑定。C02 核对显式 HL、缺失、冲突和几何不符的分流。874 项受管输入前后一致，资源已关闭，意外拒绝和真实 Provider／接收端调用均为 0。`result.json` 为 22,515 B，SHA-256 `6ed2a1409ca988f887cdcf1b02022ddb0abea65d4c0f8d39daad1371e05b61ec`。`test-reports.json` 为 1,075 B，SHA-256 `29e96472d1389b7c3902a523880330d32da97789958788ae91f1ee98362b2b9b`。[R8 输入](v1-local-candidate-2026-11-29.md#r8-独立候选与全量输入) · [C01 用例](../../../apps/api/tests/test_professional_golden_checks.py#L228) · [C02 用例](../../../apps/api/tests/test_query_filters.py#L113)

C03 在独立环回 API 和 SQLite 中回放字节校验过的小米与倍耐力官方采集材料。车型选择首代 SU7 Max 20 英寸运动轮毂，后轴 `265/40R20`，地区为 `CN`。厂家 SKU `2524000` 同为 `265/40R20`，地区为 `US`，该 SKU 声明 `AO`。车型端料号、胎侧 OE 和精确 SKU 绑定保持空值。关系预览返回 HTTP 200，尺寸匹配，地区冲突，`can_submit=false`，官方原配为 `not_established`。提交返回 HTTP 409 `fitment_relation_gate_failed`，后轴关系仍为 0，正常保存到车库后当前后轴 SKU 仍为空。

车型定位为 PDF 印刷页 3 的 W4 与快照 `/fitments/13/rear`。轮胎定位为 `NextFlight.mainProps.sizeList.ipcodes[0].id` 与快照 `/parsed_variants/0`。美国目录捕获为 589,650 B，SHA-256 `ed008f7664024f3495739f883ec666249fcb098bf91c7d525beb98779a069e61`。C03 首轮请求漏放 `query` 外层，在线查询返回 HTTP 422，脱敏回执为 471 B／`4de067cffee4b1311bfb637b79c08d962ddd8ce7cef159b1f3c504a921586d0d`。补齐后完整通过，回执 900 B／`c75a246e0038cd66d332e1dfcb240e93045e43272db8b8b06cdd6582e4a9c899`。两轮的环回 API 都已正常退出。[美国同尺寸规格页](https://www.pirelli.com/tires/en-us/car/catalog/product/new-p-zero/265_40-r20) · [本机用途夹具](../../../scripts/su7_candidate_qa.py)

归档三个回执后已清理三份自产槽，共 31,520,396 B。真人复核仍为 0／6。

## 真人复核与记账

1. 复核人在已有用途许可下先开原件，用可核对的页、表、行或 JSON 字段独立记录原值、市场、未知和冲突。随后才对照候选 API／比较页结果。记录候选版本、观察日、原件摘要和比较回执。每项可选「确认」「退回修订」「待补材料」。
2. 按既有 Golden 流程登记完整期望和实际原件 `capture_id`。车型／轮胎使用来源范围内的 case，场次成绩使用独立的 TestEvent Golden。实际审核记录绑定 case 版本及指纹、审核版本及指纹；私有系统保存审核人身份，仓库只记录角色和回执引用。[车型／轮胎合同](../../../apps/api/tire_api/golden.py) · [场次合同](../../plans/2026-10-22-test-event-golden.md)
3. 分别填真实样本已审数量、已核对的不同 SKU 配对数量、受控反例观察结果和错误次数。真实配对有人工确认和候选输出对照后，按无序配对去重，统计实际合并错误。未知或缺原件的场景保留原状态。已发现错误单列。首批样本的结果只覆盖所列市场和证据范围，发布仍需代表性覆盖。[专业 Golden 计数合同](../../plans/2026-10-18-professional-test-golden-evaluator.md)

| 样本 | 真人结论 | 审核角色／日期 | 原值、差异及定位 | case／审核版本指纹或回执 |
| --- | --- | --- | --- | --- |
| G01 车型，2 个轴位 | 待审核 |  |  |  |
| G02 美国 SKU，1 对 | 待审核 |  |  |  |
| G03 美国 SKU，1 对候选 | 待获准原件 |  |  |  |
| G04 欧洲，3 条 HL 行 | 待真人从官方原件核对 |  |  |  |
| G05 1 场，22 条选录成绩 | 待审核 |  |  |  |
| G06 欧洲 SKU，1 对 | 待审核 |  |  |  |
| C01 显式身份冲突 | R8 工程通过 |  | 私有 HTTP 拒绝绑定 | [专项回执](#r8-工程观察) |
| C02 HL 未知及冲突 | R8 工程通过 |  | 缺失和冲突保留不确定 | [专项回执](#r8-工程观察) |
| C03 跨市场自动绑定 | R8 工程通过 |  | 官方原配待核，关系提交拒绝 | [环回回执](#r8-工程观察) |

### 2026-11-30 复核前置原件核对

香港时间 10:00，按复核包路径重新读取三份可重开原件：G01 官方车型 PDF 3,240,150 B、SHA-256 `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f`；G02 美国倍耐力规格原文 598,355 B、SHA-256 `62ad2512ebde4a05e1089292f937896adec758c8814ee261825a7343003542bd`，同名 `.http.json` 传输回执 262 B 同在；G05 2017 论文 PDF 2,413,872 B、SHA-256 `85d6850a21e912d345b9eda8b9ce18564a76a020ed2e4c2a201a15a9bd616a91`。三份字节数与复核包和 `AGENTS.md` 冻结摘要一致，可交给独立复核人重开。G02 原件位于 `.artifacts/pirelli/research/`，不在 `AGENTS.md` 私有禁删清单内，清理 `.artifacts` 前需单独确认保留。

真人复核仍为 **0／6**，本轮未代替复核人作结论。
