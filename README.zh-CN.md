# maimai B50 Generator

**v0.2.0-beta.1** · [隐私政策](PRIVACY.md)

[English](README.md) | **简体中文**

一个 Chrome 扩展：从 **maimai DX NET** 读取你的成绩，生成 Best 50（新版本 15 首 + 旧版本 35 首）图片，支持国际服和日服。

![示例（虚构成绩）](docs/demo.jpg)

## 安装

1. 下载或 clone 本仓库。
2. 打开 `chrome://extensions`，开启右上角的“开发者模式”。
3. 点击“加载已解压的扩展程序”，选择本仓库的文件夹。

需要 Chrome 111 或更新版本，没有构建步骤和第三方依赖。

## 使用

1. 登录 maimai DX NET：[国际服](https://maimaidx-eng.com/maimai-mobile/home/)或[日服](https://maimaidx.jp/maimai-mobile/home/)。点击扩展图标也能找到这两个链接。
2. 点击页面左下角的 **B50** 按钮。
3. 在新打开的结果页里保存 PNG 或体积更小的 JPEG、复制图片，或导出 JSON。

界面和图片默认为英文，可以在结果页或扩展图标的菜单里切换成日语或简体中文。

## 工作原理

1. **选曲**：账号能打开官网的“Rating 对象乐曲”页时，直接使用官网名单；打不开时（日服免费课程不含此页），读取全部五个难度的成绩，自行计算并排序。结果页会注明名单来源。
2. **FC / Sync / DX 分数**：来自各难度的成绩列表。
3. **定数与曲绘**：官网不显示精确定数，使用 [arcade-songs](https://arcade-songs.zetaraku.dev/) 的数据，并按所在服取值。
4. **计算**：`floor(定数 × min(达成率, 100.5%) × 系数)`，AP / AP+ 加 1。系数表见 [`src/lib/rating.js`](src/lib/rating.js)，来源为 [Gamerch Wiki](https://gamerch.com/maimai/533647)。
5. **核对**：计算总分与官网的 DX Rating 不一致时，结果页会提示。图上显示的始终是官网的 Rating。

## 隐私

- 成绩只在你的浏览器里处理，不会上传；抓取结果存在内存中，关闭浏览器即清除。
- 扩展不读取账号密码，也不修改账号里的任何内容。
- 除官网外，只连接 arcade-songs 的数据服务器。

## 已知限制

- 大部分 BASIC 和部分 ADVANCED 谱面没有确认的定数，会使用估算值并标上 `?`，所以新手的总分可能有少许误差。
- 游戏更新后，定数数据可能需要一段时间才会跟上。
- 对于 *Link* 等同名曲，扩展会用 DX 理论分和谱面物量区分，仍有歧义时再查官网详情页的曲绘。出图前请保留官网标签页。无法区分时，结果页会提示。
- 日服目前只用模拟页面测试过，欢迎反馈。
- 官网改版后，可能需要更新 [`src/scraper.js`](src/scraper.js)。

开发说明见[英文 README](README.md#development)。

## 声明

本项目是非官方的爱好者作品，与 SEGA 无关。maimai 及曲绘等素材的权利归各自权利人所有，不在本仓库的 MIT 许可范围内。

## 许可证

[MIT](LICENSE)
