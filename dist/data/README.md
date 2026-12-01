# Botryllus Atlas 数据说明

此包用于检索已有研究数据，不是新实验。默认参考是与原始沉积序列核对的 ANISEED Botznik2013。

- proteins.json：46,519 条参考记录；名称为作者同源注释，检索标签为关键词辅助。
- quant.json：3,426 个蛋白的三组作者统计，以及 44 个样本的作者处理相对丰度；空白保留 null。
- sequences/：按完整蛋白 ID 分片的氨基酸序列；保留 X。
- peptides/：已验证的肽段映射；start 从 0 开始，end 不包含在区间内。
- hne.json：最终发表版补充表中的 HNE 证据与组间比较。缺少明确位点标识的定量行不会被强行分配到某个残基。
- raw-files.json：62 个原始/鉴定文件约 101.05 GB，加两个 Skyline 包约 17.42 GB 的远程清单。巨型文件没有下载到此包。
- validation.json、scientific-qa.json：导入、统计、序列、肽段与位点校验。

C = 实验室 Santa Barbara（12）；W = 野外 Santa Barbara（12）；T = 野外 Des Moines（20）。CW = C/W，CT = C/T，TW = T/W。2024 与 2025 研究使用同一批原始质谱资料。

S2 的倍数、校正后 p 值与作者差异标记原样保留。显著性标准为校正后 p<0.05 且变化超过两倍；S3 的样本丰度均值不应自行替代模型估计的倍数。HNE 比值不是绝对位点占有率；HNE 表中的 p 未自动当作多重检验校正结果。

每个条目保留源文件工作表/行号。本文中的蛋白名称大多为同源注释，不等于功能验证。完整来源与版本见 manifest.json。
