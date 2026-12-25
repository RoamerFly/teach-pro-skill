# 本地回答排版依赖

固定版本：Marked 18.0.14（MIT），DOMPurify 3.4.16（Apache-2.0 / MPL-2.0 双许可）。原始发行文件与许可证随课程部署，不依赖 CDN 或学员安装 npm。

来源：npm 官方 registry 的 marked-18.0.14.tgz、dompurify-3.4.16.tgz。下载时验证 dist.integrity SHA-512 后提取浏览器发行文件；无源码修改。

- Marked 包校验：`sha512-mBHK6FBHuBAlhgRe88w9F0O1AbwwXJUcQibUbC/QcdTbVGAD7aWza+xt3N6oT/jCZx3/OMeS+8rnuiHZcQ9s7A==`
- DOMPurify 包校验：`sha512-sqo+pNp3qRhCIpbgRi1y8Tgk27Bo2Ry7w0dC1NBeNTdZChWjz9Xb/KOoZbRP/R6pQZ80Qw8YhXw13hWWBbMRnQ==`

升级时重新核实来源、许可和测试，不直接修改发行脚本。

## 课程动效

[Anime.js 5.1.0](https://github.com/juliangarnier/anime/tree/271ec6787976305647d63cb4d406a8b3ca4fe447) 的原始 UMD 文件及 [MIT 许可证](anime/anime.LICENSE) 仅随声明使用的课程部署。Git 原件 SHA-256 为 `9df840054841d06180fd6c745210647316baaef08b63b066497c38c4590defd2`。
