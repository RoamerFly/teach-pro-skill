# 上架包与展示头像分离

旧包 SHA-256 为 7179656a92b10daf399142bba824c89fa155de9db765c5f2c2843c32f9945169。唯一超过 1 MB 的文件为 teach-pro/assets/teach-pro.png，解压后有 1,218,692 字节。上架头像由用户单独提供，仓库 README 与 Pages 共用 example/showcase/assets/teach-pro.png。Skill 内部说明与配置移除图标引用，课程内容及运行逻辑未改动。

构建流程按十进制 MB 校验 ZIP、解压总量、单文件体积与文件数量。元数据字段检查仅在 SKILL.md 的头部分隔符内进行，兼容 LF 与 CRLF。

本机运行 python -B -m unittest tests.test_build_release tests.test_public_demo tests.test_readme_visuals tests.test_package_layout，通过 36 项。暂存树构建 Pages 成功，核对 ZIP 完整性与 YAML 解析，通过 185 个成员的头像内容及路径检查。ZIP 共 652,536 字节，解压后 1,540,873 字节，最大成员 assets/style.css 为 98,443 字节。SHA-256 为 7617656a656fa21391aa4a2de61ac0701ffd351bf27407c30df970b764ec9ada。未提交市场审核。
