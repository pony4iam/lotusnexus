/**


 */

export interface KnowledgeTemplate {
  id: string;
  type: string;
  label: string;
  icon: string;
  description: string;
  title: string;
  content: string;
}

const templates: KnowledgeTemplate[] = [
  {
    id: 'integ-case',
    type: 'integration_case',
    label: '集成案例',
    icon: '🔗',
    description: '记录客户集成方案，含场景、配置、验证步骤',
    title: '[客户名] [系统名] 集成案例',
    content: `## 背景
<!-- 客户名称、项目背景、集成需求 -->

## 集成场景
<!-- 需要集成的系统、协议、数据流方向 -->

## 环境信息
| 项目 | 值 |
|:----|:----|
| 客户 | |
| 产品版本 | |
| 对接系统 | |
| 协议 | |
| 部署方式 | |

## 配置步骤

### 1. [步骤名称]

### 2. [步骤名称]

## 验证方法
<!-- 集成完成后如何验证 -->

## 注意事项
<!-- 踩坑记录、约束条件 -->

## 参考
<!-- 相关文档链接 -->
`,
  },
  {
    id: 'ref',
    type: 'reference',
    label: '技术参考',
    icon: '📖',
    description: 'API 文档、配置参数、功能说明',
    title: '[模块名] 技术参考',
    content: `## 概述
<!-- 模块 / 功能简介 -->

## 接口说明

### [接口名称]

| 项目 | 值 |
|:----|:----|
| 方法 | |
| 路径 | |
| 参数 | |

## 配置项

| 参数 | 类型 | 默认值 | 说明 |
|:----|:----|:------|:-----|
| | | | |

## 限制与约束
<!-- 已知限制、性能边界 -->
`,
  },
  {
    id: 'troubleshoot',
    type: 'troubleshoot',
    label: '故障排查',
    icon: '🔧',
    description: '记录已知问题、排查步骤、解决方案',
    title: '[问题简述] 排查记录',
    content: `## 问题描述
<!-- 发生了什么、现象是什么 -->

## 影响范围
<!-- 哪些系统/用户受影响 -->

## 排查过程

### 1. 初步诊断

### 2. 深入分析

### 3. 根因确认

## 解决方案

### 临时方案
<!-- 紧急恢复步骤 -->

### 长期方案
<!-- 彻底修复方案 -->

## 预防措施
<!-- 如何避免再次发生 -->

## 时间线
| 时间 | 事件 |
|:----|:-----|
| | |
`,
  },
  {
    id: 'config-tpl',
    type: 'config_template',
    label: '配置模板',
    icon: '⚙️',
    description: '产品配置指南、参数速查',
    title: '[场景] 配置模板',
    content: `## 适用场景
<!-- 该配置模板适用的场景 -->

## 前置条件
<!-- 配置前需要确认的项 -->

## 配置参数

### [模块名称]

\`\`\`[语言]
[配置代码]
\`\`\`

## 验证配置
<!-- 配置生效后如何验证 -->

## 回滚方案
<!-- 配置出错如何恢复 -->
`,
  },
  {
    id: 'howto',
    type: 'howto',
    label: '操作指南',
    icon: '📋',
    description: '操作步骤、流程指引',
    title: '[操作名称] 操作指南',
    content: `## 目标
<!-- 完成该操作后能达到什么效果 -->

## 前置条件
<!-- 操作前需要确认的项 -->

## 操作步骤

### 1. [步骤名称]
<!-- 步骤说明 -->

### 2. [步骤名称]
<!-- 步骤说明 -->

## 预期结果
<!-- 操作成功后的状态 -->

## 常见问题
<!-- 操作中可能遇到的问题 -->
`,
  },
];

export default templates;

/* STRIPPED */
export function getTemplatesByType(type?: string): KnowledgeTemplate[] {
  if (!type) return templates;
  return templates.filter(t => t.type === type);
}

export function getTemplateById(id: string): KnowledgeTemplate | undefined {
  return templates.find(t => t.id === id);
}
