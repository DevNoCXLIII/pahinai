# Pahinai

Pahinai is a single-location university library circulation system with a student portal. It tracks a catalog of books, the physical copies the library owns, the loans that move those copies between the library and students, and the people who manage and use them.

## Language

### Catalog

**Book**:
A title-level catalog record for an intellectual work or edition, independent of how many physical items the library owns.
_Avoid_: Title, item, volume

**Copy**:
One physical item of a **Book**, identified by a unique **Copy Code** and tracked through its own lifecycle.
_Avoid_: Book, item, inventory unit

**Copy Code**:
The unique human-readable identifier printed on a **Copy** and used at the circulation desk.
_Avoid_: Barcode, accession number

**Barcode**:
A machine-readable rendering of a **Copy Code**.
_Avoid_: Copy code

**Catalog**:
The collection of **Books** and their **Copies**.

**Book Tags**:
Genre and subject labels attached to a **Book** for discovery and future **Recommendations**.
_Avoid_: Categories, genres

**Available**:
The state of a **Copy** that is in the library and can be checked out.
_Avoid_: In stock, free

**On Loan**:
The state of a **Copy** currently attached to an **Active Loan**.

**Lost**:
The state of a **Copy** that is not expected to return and requires **Resolution**.

**Damaged**:
The state of a **Copy** that is unusable and requires **Resolution**.

**Withdrawn**:
The state of a **Copy** permanently removed from circulation.

### Circulation

**Loan**:
A recorded transfer of a **Copy** to a **Student**, with a **Due Date** and an obligation to return the **Copy**.

**Active Loan**:
A **Loan** that has not been returned or resolved.

**Checkout**:
The act of creating a **Loan** for an **Available Copy** and a **Student**.

**Return**:
The act of closing an **Active Loan** and making its **Copy** **Available** again.

**Due Date**:
The local date and time by which an **Active Loan** must be returned.

**Overdue**:
An **Active Loan** past its **Due Date**.

**Renewal**:
A librarian-granted extension of an **Active Loan**'s **Due Date**, permitted once per **Loan**.

**Borrowing Limit**:
The maximum number of **Active Loans** a **Student** may hold, normally three.

**Override**:
A librarian's recorded exception to the **Borrowing Limit** for one **Checkout**. An **Override** never bypasses a **Borrowing Block**.

**Borrowing Block**:
A condition that prevents a **Student** from starting a new **Loan**: any **Overdue** **Loan**, any unresolved **Lost** or **Damaged Copy**, or a **Deactivated Account**.
_Avoid_: Ban, suspension, penalty

**Resolution**:
A librarian's recorded close-out of a **Lost** or **Damaged Copy** and its **Loan**, with a note, after which the case no longer causes a **Borrowing Block**.

**Due Slip**:
A printed record of a **Checkout** showing the **Student**, the **Copy**, and the **Due Date**.

**Reminder**:
An email about an approaching **Due Date** or an **Overdue Loan**.

**Fine**:
A monetary charge for an overdue, lost, or damaged item. Pahinai does not use fines; **Borrowing Blocks** and **Resolution** serve that purpose.

### People and access

**Student**:
A borrower enrolled at the university, identified by a unique **Student Number**.

**Student Number**:
The university-issued identifier a **Student** uses to sign in and that librarians use to find them.
_Avoid_: Username, ID

**Librarian**:
The staff role responsible for the **Catalog**, **Copies**, and circulation. A **Librarian** cannot manage user accounts.

**Admin**:
The staff role responsible only for user accounts and roles. An **Admin** has no access to the **Catalog** or circulation.

**Account**:
The authentication identity for exactly one **Admin**, **Librarian**, or **Student**.
_Avoid_: User, login

**Role**:
One of Admin, Librarian, or Student. A **Role** determines which parts of Pahinai an **Account** can use.

**Active Account**:
An **Account** whose owner may sign in and, for a **Student**, borrow.
_Avoid_: Enabled, active user

**Deactivated Account**:
An **Account** that cannot sign in or start new **Loans**. Its existing **Loans** remain until returned or resolved.
_Avoid_: Disabled, suspended

**Setup Link**:
A single-use, expiring link emailed to a new **Account** that signs the owner in and requires them to choose a password.
_Avoid_: Invite, activation email

**Password Reset Link**:
A single-use, short-lived link that lets the owner of an existing **Account** choose a new password.

### Out of scope for v1

**Hold**:
A request for a **Book** whose **Copies** are all **On Loan**. Not part of v1.

**Recommendation**:
A future suggestion of **Books** based on a **Student**'s **Loan** history and **Book Tags**. Not part of v1.
