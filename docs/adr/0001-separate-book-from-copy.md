# Separate Book from Copy

We model a **Book** as the title-level catalog record and a **Copy** as each physical item, with **Loans** attached to **Copies**. A quantity field on **Book** would be simpler, but it cannot identify which item is out, lost, or damaged, and it cannot support barcode-first circulation or per-copy history.

**Considered Options**: a **Book** with total and available counts (rejected: no item-level identity); **Book** + **Copy** + Edition (rejected for v1: there is no requirement to manage multiple editions as separate catalog layers).
