# 后备箱空间挑战（固定吸附点还原版）

这是最初的 Three.js 固定摄像机版本：程序化车辆后备箱 + 五件程序化行李 + 每件行李一个固定隐藏吸附点。

## 当前版本特点

- 不使用后备箱照片背景
- 不使用整车 GLB
- 不使用多候选槽位
- 不使用剩余物品回溯求解
- 不使用假 3D 双区域布局
- 固定摄像机
- 鼠标和触摸拖动
- 90° 左右旋转
- 固定隐藏槽位吸附
- 放置失败自动回到拖拽前位置
- 取回、重置、进度和完成弹窗

## 运行

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
npm run preview
```

## 主要文件

```text
index.html
src/main.js
src/style.css
README.md
```

`src/modelLoader.js`、`src/trunkPhotoData.js`、`public/config/vehicles.json` 等后续实验文件即使还在目录中，也不会被当前入口引用。
