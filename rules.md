# Plan merge rules

The synthetic XML format is independently defined for this demo. It does not support third-party production files.

| Rule | Expected behavior | Evidence |
|---|---|---|
| PLAN-001 | Require two to eight input XML files. | Preview API validation |
| XML-001 | Reject malformed or oversized documents and DTDs. | API checks |
| XML-002 | Require a version 1 cabinet-plan root containing rooms. | API checks |
| ROOM-001 | Require a named room, one measurements element, and at most one finish. | API checks |
| ROOM-002 | Require positive width and height values in millimetres. Preserve accepted dimension text exactly. | Valid preview and export |
| ROOM-003 | Reject duplicate names after trimming, ignoring case, and point to both source files. | Duplicate workflow |

Aggregate valid rooms in upload order. If any issue exists, return the preview and issues without an export. The preview does not modify inputs or persist uploads. Browser upload limit is 250 KB per file. No database or AI is needed.