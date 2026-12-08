# C 端本地联调清单

## 准备

1. 进入 `backend`，复制 `.env.example` 为 `.env`，按本地环境填写 `DATABASE_URL`、`JWT_SECRET`、`WX_APPID`、`WX_APPSECRET`。
   - `WX_APPSECRET` 只放在本地 `.env`，不要提交到仓库或写入文档。
2. 依次执行：
   ```bash
   cd backend
   npm run db:push
   npm run seed
   npm run dev
   ```
3. 另开终端启动管理端：
   ```bash
   cd admin
   npm run dev
   ```
4. 打开微信开发者工具，导入 `LBBBS-demo2-wechat-app-mall`。
   - 确认 AppID 为 `wxcdb7801fc226fdf4`。
   - 在详情/本地设置中开启“不校验合法域名”。
   - 本地 API 地址来自 `config.js`：`http://localhost:3000/api/v1`。

## 验证步骤

1. 编译无报错，启动后首屏为首页。
2. tabBar 只有 4 项：首页、分类、购物车、我的。
3. 首页、分类、商品列表、商品详情能加载家具种子数据。
4. `wx.login` 静默登录成功，`Storage` 中可见 `token`、`uid`、`openid`。
5. 商品详情加入购物车，购物车角标出现在第 3 个 tab，数量正确。
6. 进入确认订单页，选择/填写收货信息后提交。
   - 仅创建演示订单，不调用 `wx.requestPayment`。
   - 支付组件不会出现。
7. 提交后跳转到订单列表，可看到刚刚创建的订单。
8. 打开订单详情，能看到订单号、状态、收货信息和商品明细。
9. 取消订单后，库存与销量回滚，订单状态显示已取消。
10. 我的页面打开正常，不再请求优惠券、资产、积分、会员卡接口。
11. 管理端可登录，并能维护分类、商品、商城配置、管理员与审计日志。
12. 隐藏页面（优惠券、积分、分销、直播、VOP、画布营销等）无可达入口。

## 自动化验收（2026-12-08）

- C 端：6 个测试文件、16 个测试全部通过。
- 后端：14 个测试文件、43 个测试全部通过；`npm run check:openapi` 与 `npm run build` 通过。
- 管理端：2 个测试文件、2 个测试全部通过，`npm run build` 通过。
- CI：`.github/workflows/ci.yml` 已覆盖 C 端、后端、管理端，并执行 OpenAPI 一致性检查。
- 新增覆盖：
  - 401 / token 过期时清 `token`、`uid`、`openid` 并跳登录。
  - 错误码到稳定中文文案的映射，并接入请求层和 WXAPI 兼容层。
  - 未登录提交订单返回 `E_UNAUTHORIZED` 并跳登录，不发起下单请求。
  - 多商品下单时，若后一件库存不足，前一件不扣库存、不加销量、不产生订单。
  - C 端公开接口只返回 `status=ON` 数据和上架分类。
  - 管理员禁用后已签发 token 失效；密码错误 5 次锁定；非管理员无法调用管理接口。
  - C 端用户禁用后已签发 token 失效，商品 OFF 状态不会进入公开接口。
  - 上传文件类型/大小校验、删除引用数量返回、取消订单事务回滚。
  - Zod、Multer、Prisma 错误统一映射为业务错误码，并输出结构化日志。
  - OpenAPI 生成类型与 Express 路由一致性检查。

## 已知限制

- 购物车仅存本地 `Storage`，不落后端。
- 订单为演示订单，无支付、物流、售后、评价、核销、IoT 能力。
- 会员资产、优惠券、积分、分销相关入口已移除或置空。
- 手机端真机预览需保证手机可访问开发机 `localhost`；否则请将 `config.js` 的 `apiBaseUrl` 临时改为局域网地址。
