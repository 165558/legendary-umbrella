# 拾光孢园 · Gleamspore Conservatory

一款 100% 原创的放置养成游戏：在漂浮的玻璃孢园里做一名守灯人，轻触穹顶收集光露，培育会发光的孢灵，等待潮汐，然后用一轮落日换来更亮的年轮。

- 在线试玩：https://37mjhmtobtao1grnyvz.traesite.cn
- 技术栈：Taro 4 + React 18 + TypeScript + Sass
- 双端：H5 网页 / 微信小程序（同一套源码）

## 玩法

- **轻触穹顶**：收集光露，灯芯等级越高收获越多。
- **培育孢灵**：8 种原创孢灵（微光苔 → 归墟孢云），每种提供不同的每秒产出，支持 ×1 / ×10 / 最大批量购买。
- **潮汐涌动**：每 90 秒触发一次，12 秒内全部产出 ×3。
- **落日重生**：累计光露达到 100 万后可重生，将进度兑换为永久年轮，每枚年轮提升 10% 全部产出。
- **离线生长**：离开后孢园继续缓慢生长，回来可领取一半的夜间光露；存档写入本地。

## 本地运行

```bash
npm install
npm run dev:h5       # H5 开发
npm run build:h5     # H5 生产构建，输出到 dist/
npm run dev:weapp    # 微信小程序开发
npm run build:weapp  # 微信小程序构建，输出到 dist/
```

微信小程序构建后，用微信开发者工具导入项目根目录即可预览（`project.config.json` 已指向 `./dist`）。

## 目录结构

```
src/
  game/          # 纯逻辑：数据表、数值引擎、存档
  hooks/         # useGame：tick、自动保存、离线收益
  pages/index/   # 游戏主界面与样式
  app.ts         # Taro 应用入口
config/          # Taro 构建配置（h5 / weapp）
```

## 说明

游戏内的命名、文案、数值与视觉均由本项目原创实现，未使用任何第三方素材。
