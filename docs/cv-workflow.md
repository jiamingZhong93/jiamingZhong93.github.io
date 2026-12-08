# CV maintenance / 简历维护

CV 分为两种维护源：**履历手动填写，论文从 Google Scholar 导出的 BibTeX 更新**。
目前生成三页英文 PDF：第一页为研究与履历，第二页为 Publications，第三页为
Funding Proposal Experience、Awards 与 Services。保留简洁的衬线字体、左侧章节名与右侧日期。
网站的论文列表与 CV 相互独立。

## 一条命令更新

在 `D:\Homepage` 中运行：

```powershell
.\build-cv.cmd "C:\Users\j52zhong\Downloads\citations.txt"
```

这个命令会：

1. 解析并校验 Scholar 导出的 BibTeX（`.txt`、`.bib` 均可）。
2. 校验通过后，将完整导出快照保存为 `cv/publications.bib`。
3. 读取你手动填写的 `_data/cv.yml`，生成 `cv/generated/*.tex`。
4. 自动分类、排序论文，编译两次，更新 `files/CV_JiamingZhong.pdf`。

它不会改写 `_data/cv.yml`，也不会修改网站的 `_data/publications.json`。
每次导入替换的是**完整论文列表**，所以请导出 Scholar 中全部需要列出的记录。
空文件、非 BibTeX 文件或缺少必要字段的记录会导致导入失败，保留原快照。

若只是修改履历，或已手动替换 `cv/publications.bib`，运行：

```powershell
.\build-cv.cmd
```

Windows 脚本会优先使用 Node.js，也兼容本机 Codex 提供的 Node.js。
已有 Node.js/npm 的其他环境可用 `npm run cv:build -- "path/to/citations.txt"`，
或直接运行 `node scripts/build-cv.cjs "path/to/citations.txt"`。
编译还需要 pdfLaTeX（TeX Live 或 MiKTeX）。首次使用仓库先安装 Node.js/npm 并运行 `npm ci`。
编译日志和导入报告位于 `_site/cv-build/`。本地构建不提交、不推送、不发布。

## 手动内容在哪里填

所有非论文信息都在 **`_data/cv.yml`**；初稿取自网站及你提供的 CV，之后独立维护。
网站资料变化不会自动覆盖 CV 中手动修改的内容。

| YAML 字段 | 内容 |
| --- | --- |
| `profile` | 姓名、邮箱、单位、网站、Scholar 链接 |
| `research_vision` | 公式三项，以及公式下的一行方法概述 |
| `research_interests` | 应用领域，排版时自动使用斜体 |
| `experience` | 工作经历：`title`、`dates`、`detail`、可选 `note` |
| `education` | 教育经历与导师信息，字段同上 |
| `teaching` | 课程、年月、学校、讲座内容，字段同上 |
| `mentoring.students` | 姓名、学位、院系、合作机构、日期；当前 `mentoring.enabled: false`，整节不输出 |
| `funding_proposals` | 资助申请经历；字段同经历，不等同于获批资助 |
| `awards` | 奖励、日期及授予单位 |
| `services.reviewing` | 审稿刊会/机构名称列表，不填写年份 |

资助申请经历记录的是申请参与经验，不表示获得资助；未获批申请也可列在该节，
不要将其标作已获基金或填写不存在的获资金额。

数组条目按填写顺序显示。经历、教育、教学、指导、申请经历和奖励可加
`enabled: false` 暂时隐藏。例如：

```yaml
teaching:
  - title: "MTE 484: Digital Control Applications"
    dates: Dec 2026
    detail: University of Waterloo
    note: "Guest lecture: Learning-based and Distributed Model Predictive Control"
    enabled: true
```

## 论文分类、排序与标记

论文的标题、作者、年份、刊会和专利信息全部来自 `cv/publications.bib`。
脚本自动识别 Journal Articles、Conference Papers、Preprints 和 Patents；博士论文
单列 Thesis，无法判断的条目保留在 Other Publications 并给出提示。

每类按年、月、日从新到旧排列；只有年份时不猜月份，同年记录按标题稳定排序。
按 DOI 或文献类型/标题/年份/第一作者保守去重。专利申请保留原来的申请状态。
记录数量、分类、提示和去重结果可查 `_site/cv-build/publication-import.json`。

共同一作、通讯作者和 Scholar 错误导出的条目类型，在 **`cv/publication-annotations.yml`**
按 BibTeX key 手动配置。这些注释只影响分类和贡献标记，不新增论文或补造书目信息。
例如当前 Scholar 将博士论文导出为 `@article`，这里明确标注为 `thesis`。
若重新导出的 BibTeX key 变化，请同步修改对应注释。

所有源作者均保留，Jiaming Zhong 加粗。若 Scholar 原文件使用 `and others`，CV 显示
`et al.` 并提示；若缺完整 DOI、URL 或 arXiv ID，不生成猜测链接。当前 CoInfra 导出
即有作者截断和 arXiv ID 不完整两项提示，可在下次导出中补全。

```powershell
node scripts/test-cv-publications.cjs
```

运行导入器的分类、排序、转义、去重及输入校验测试。

## LaTeX、Overleaf 与 GitHub

版式在 `cv/main.tex`；内容导出到 `cv/generated/`，下次构建会覆盖 generated 文件。
Overleaf 使用 `main.tex` 和 `generated/` 即可独立编译，编译器选 pdfLaTeX。
在 Overleaf 修改事实内容后，也请同步回 `_data/cv.yml` 或 BibTeX 快照，避免下次构建丢失。

构建后打包：

```powershell
Compress-Archive -Path cv/main.tex,cv/README.md,cv/generated -DestinationPath _site/CV_JiamingZhong_Overleaf.zip -Force
```

将 ZIP 上传 Overleaf 的 New Project → Upload Project。保留 `cv/`、`_data/cv.yml`、
脚本和最终 PDF，后续随网站仓库提交至 GitHub 即可备份。源文件不随网站公开发布。
Overleaf 与 GitHub 的直接同步需要相应订阅，且需手动推送/拉取；本流程无需连接账户。

相关说明：[Overleaf 上传项目](https://docs.overleaf.com/managing-projects-and-files/uploading-a-project)、
[GitHub 同步](https://docs.overleaf.com/integrations-and-add-ons/git-integration-and-github-synchronization/github-synchronization)、
[Scholar 导出](https://scholar.google.com/intl/en-US/scholar/citations.html)。
