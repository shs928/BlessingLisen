# 参与贡献（Contributing to Lisen）

感谢你关注 **聆记（BlessingLisen）**！欢迎通过以下方式参与开源共建：

- **提交 Bug 反馈**：在 [GitHub Issues](https://github.com/shs928/BlessingLisen/issues) 描述遇到的问题、复现步骤、操作系统版本及日志片段。
- **提出功能建议**：欢迎分享你在字幕制作、课程/会议总结或在线视频转写方面的需求。
- **提交 Pull Request**：欢迎直接 Fork 仓库并提交 PR，提交前请确保运行：
  - 前端：`cd desktop && pnpm build && pnpm test && pnpm lint`
  - 后端：`cargo test && cargo clippy --all-targets -- -D warnings`
  - 多语言检查：`uv run scripts/check_i18n.py`
