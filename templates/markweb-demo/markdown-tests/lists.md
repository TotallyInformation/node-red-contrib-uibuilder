---
title: Lists
description: Markweb list features.
author: Julian Knight (Totally Information)
created: 2026-03-26 17:08:46
updated: 2026-12-03 18:15:44
status: Complete
---

## Unordered Lists

This is a plain bulleted list using leading asterisks or dashes. Nested lists are supported.  The output uses HTML standard `<ul>` and `<li>` tags for ease of styling.

* Item 1
* Item 2
  * Nested item 2.1
  * Nested item 2.2
* Item 3

* Alternative syntax
* Using dashes
* Works the same

## Ordered Lists

This is a numbered list using leading numbers followed by a period. Nested lists are supported and can use any numbering scheme. The output uses HTML standard `<ol>` and `<li>` tags for ease of styling.

1. First item
    * Nested item 1.1
    * Nested item 1.2
2. Second item
   100. Nested item 2.1
   101. Nested item 2.2
   102. Nested item 2.3
3. Third item
    1. Nested item 3.1
    2. Nested item 3.2

## Task Lists (GFM Extension)

 The output uses HTML standard `<ul>` and `<li>` tags for ease of styling. The checkbox has the class `.task-list-item-checkbox`. Checked boxes have the attribute `checked`. The item text has the class `task-list-item-text`,

* [x] Completed task
* [ ] Incomplete task
  * [ ] Subtask 1
* [ ] Another incomplete task

> [!NOTE]
> Task lists are _not_ interactive checkboxes. They are rendered as static lists with checkboxes that are either checked or unchecked based on the markdown syntax.
>
> To create an interactive checklist, use a dynamic list from Node-RED using UIBUILDER features.

## Definition Lists

Outputs HTML standard `<dd>` and `<dl>` tags so you can easily style them using standard CSS.

```
Term 1
:   Definition 1

Term 2
:   Definition 2a
:   Definition 2b
```

Term 1
:   Definition 1

Term 2
:   Definition 2a
:   Definition 2b

## Custom list styles

You can create custom styled lists using standard HTML

```html
<ul style="list-style-type: '🤔';">
    <li>Emoji bullets</li>
    <li>Another item</li>
</ul>
<ol style="list-style-type: upper-roman;">
    <li>Upper Roman numerals</li>
    <li>Another item</li>
</ol>
```

<ul style="list-style-type: '🤔';">
    <li>Emoji bullets</li>
    <li>Another item</li>
</ul>
<ol style="list-style-type: upper-roman;">
    <li>Upper Roman numerals</li>
    <li>Another item</li>
</ol>
