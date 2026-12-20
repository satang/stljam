# StlJam 使用指南

[English](guide.md) · [Español](guide.es.md) · [Português (Brasil)](guide.pt-BR.md) · [Français](guide.fr.md) · [Deutsch](guide.de.md) · [简体中文](guide.zh-Hans.md)

在浏览器中审阅零件和装配体。每条评论都会保存版本和视图，方便智能体定位需要修改的 CAD 几何体。

## 安装与首次审阅

安装 [Node.js](https://nodejs.org/) 24 或更高版本。无需连接智能体即可试用齿轮箱示例。

```sh
npx -y @satang2/stljam@latest demo
```

打开终端显示的链接。在**帮助** → **语言**中选择语言。浏览器会记住选择，名称和评论保留原文。用**加载模型**打开 STL、3MF 或资源内嵌的 GLB 文件。

1. 选择 Housing，然后点击**隔离所选零件**。点击背景取消选择。
2. 移动**剖切**平面。用**测量**依次点击两个表面。距离按网格计算，精确尺寸请在 CAD 中核对。
3. 用**点**标记位置，或用**区域**拖出范围。输入“向外加厚这面壁，保持内表面不动”。按回车键或点击**添加评论**。
4. 检查列表，编辑或删除评论，再点击**提交审阅**。运行以下命令生成第二个示例版本。

```sh
npx -y @satang2/stljam@latest demo --next
```

**比较**同步相机、剖切面和共有零件的可见性。壁厚从 2 毫米增加到 2.8 毫米。打开 v1 的评论即可查看原视图和截图。

用以下命令直接从 GitHub 运行 0.1.11。在末尾加上 `--next` 即可生成 v2。

```sh
npx -y https://github.com/satang/stljam/releases/download/v0.1.11/satang2-stljam-0.1.11.tgz demo
```

## 零件与标注

用图钉固定零件或组，拖动手柄或按 ↑ 和 ↓ 排序。用 ← 和 → 调节分隔条。琥珀色圆点表示有变化。可以隔离变更的零件、恢复原视图或撤销可见性更改。

针对可见零件发表评论时，零件列表随评论固定保存。评论旁的眼睛控制该条标注。**评论**旁的眼睛可**隐藏所有标注**或**显示所有标注**。切换版本时会清除过期的零件 ID，并优先使用目标版本保存的视图。

用**涂绘**在表面拖动标记。在**绘制**中，铅笔使用剖切平面，或经过首个点并面向相机的平面。两个表面之间的箭头连接三维端点。每条评论最多保存四个视图。按住右键拖动旋转，同时按 Shift 平移，滚轮缩放。剖切填充是虚拟表面，请在实际表面测量以便识别 CAD 面。

## 连接智能体

选择适合智能体的命令，将路径替换为项目目录的绝对路径，再开启新会话。Windows 示例为 `C:\CAD\Gearbox`。

**Codex**

```sh
codex mcp add stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

**Claude Code**

```sh
claude mcp add --transport stdio stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

请智能体打开装配体、分享链接并等待反馈。显示“**智能体正在等待反馈**”时，智能体会直接收到提交内容。否则点击**复制消息**，将内容粘贴到对话中。

**更正已提交内容**会打开副本。**提交更正**替换本轮反馈，**放弃更正**保留原内容。删除全部评论后可撤回提交。**补充反馈**为同一版本开启独立的新一轮反馈。

## 发布装配体

将示例保存为 `manifest.json`，与两个 STL 文件放在同一目录。每个实例单独导出，跨版本保持 ID 稳定。文件路径相对于清单。使用 `group` 对零件分组，用 `source` 指向可编辑的源模型。

```json
{
  "parts": [
    { "id": "housing", "label": "Housing", "file": "housing.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body", "group": ["Gearbox", "Enclosure"] },
    { "id": "lid", "label": "Lid", "file": "lid.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body001", "group": ["Gearbox", "Enclosure"] }
  ]
}
```

发布 v1 并查看反馈。修改 CAD 并重新导出后再执行最后一条命令。

```sh
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --title "Gearbox" --request gearbox-v1
npx -y @satang2/stljam@latest feedback gearbox
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --base 1 --request gearbox-v2 --note "Thickened the left wall outward."
```

服务器监听 `127.0.0.1`。查看器和智能体应使用相同的端口和数据目录。截图和版本保存在 `~/.stljam`。更新后请重启服务器。报告问题时，在**帮助**中选择**复制系统信息**，分享前请检查内容。
