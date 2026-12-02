"use client";

import { useActionState, useState } from "react";
import { createUserAction } from "@/app/actions/admin-users";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { ManagedUserRole } from "@/server/admin-users";

export function CreateUserForm() {
  const [state, formAction, pending] = useActionState(createUserAction, {});
  const [role, setRole] = useState<ManagedUserRole>("student");

  return (
    <form action={formAction} className="space-y-6">
      {state.error ? <FormMessage>{state.error}</FormMessage> : null}

      <Field
        label="Role"
        htmlFor="role"
        hint="Roles stay separate. Admin manages accounts; librarians run circulation."
      >
        <Select
          id="role"
          name="role"
          value={role}
          onChange={(event) => setRole(event.target.value as ManagedUserRole)}
          aria-describedby="role-hint"
        >
          <option value="student">Student</option>
          <option value="librarian">Librarian</option>
          <option value="admin">Administrator</option>
        </Select>
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" htmlFor="name">
          <Input id="name" name="name" autoComplete="name" required />
        </Field>

        <Field
          label="Email address"
          htmlFor="email"
          hint="The setup link and password resets go here."
        >
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            aria-describedby="email-hint"
            required
          />
        </Field>
      </div>

      {role === "student" ? (
        <div className="space-y-5 border-t border-line pt-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Student number"
              htmlFor="studentNumber"
              hint="The student signs in with this number."
            >
              <Input
                id="studentNumber"
                name="studentNumber"
                autoComplete="off"
                aria-describedby="studentNumber-hint"
                required
              />
            </Field>

            <Field label="Program" htmlFor="program">
              <Input id="program" name="program" required />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Year level" htmlFor="yearLevel">
              <Select id="yearLevel" name="yearLevel" defaultValue="1">
                {[1, 2, 3, 4, 5, 6].map((year) => (
                  <option key={year} value={year}>
                    Year {year}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Section (optional)" htmlFor="section">
              <Input id="section" name="section" />
            </Field>
          </div>
        </div>
      ) : null}

      <div className="border-t border-line pt-6">
        <Button type="submit" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </div>
    </form>
  );
}
