# Keep Admin, Librarian, and Student strictly separate

**Admin** manages accounts only, **Librarian** manages the catalog and circulation, and **Student** borrows and views their own loans. No role inherits another role's capabilities. This is deliberately stricter than a hierarchy: operational convenience would let an **Admin** run the desk, but literal separation keeps account administration from becoming a back door into circulation records.

**Consequences**: an **Admin** who also works the desk needs a separate **Librarian Account**. An **Admin** cannot see catalog or loan data, including for oversight.
