---
title: Generate various list types from simple input data
description: |
  Turns an array/object simple, accessible list.
created: 2023-02-24 16:49:49
updated: 2026-12-06 19:49:22
status: Complete
---

## Array (list) input

The input message sent to the "List" element type is usually an `array` (list) of text items.

In Node-RED, you can use the `JSON` type in an inject or change node for example and use something like:

```json
[ "Item 1", "Item 2", "Item 3" ]
```

## Object input

Alternatively, you can send an `object`:

```json
{
    "L1": "LI One",
    "L2": "LI Two",
    "L3": "LI Three a",
    "L4": [
        "LI Four a",
        "LI Four b"
    ]
}
```

In which case, each generated list item gets a `data-row-name` attribute matching the corresponding property name.
