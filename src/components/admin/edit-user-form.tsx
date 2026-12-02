"use client";

import { useActionState } from "react";
import { updateUserAction } from "@/app/actions/admin-users";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type EditUserFormProps = {
  user: {
    id: string;
    role: string | null;
    name: string;
    email: string;
    username: string | null;
    displayUsername: string | null;
    program: string | null;
    yearLevel: number | null;
    section: string | null;
  };
};

export function EditUserForm({ user }: EditUserFormProps) {
  const [state, formAction, pending] = useActionState(updateUserAction, {});
  const isStudent = user.role === "student";

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="userId" value={user.id} />
      <input type="hidden" name="role" value={user.role ?? ""} />

      {state.error ? <FormMessage>{state.error}</FormMessage> : null}
      {state.success ? (
        <FormMessage tone="success">{state.success}</FormMessage>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" htmlFor="name">
          <Input
            id="name"
            name="name"
            defaultValue={user.name}
            autoComplete="name"
            required
          />
        </Field>

        <Field label="Email address" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={user.email}
            autoComplete="email"
            required
          />
        </Field>
      </div>

      {isStudent ? (
        <div className="space-y-5 border-t border-line pt-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Student number" htmlFor="studentNumber">
              <Input
                id="studentNumber"
                name="studentNumber"
                defaultValue={user.displayUsername ?? user.username ?? ""}
                autoComplete="off"
                required
              />
            </Field>

            <Field label="Program" htmlFor="program">
              <Input
                id="program"
                name="program"
                defaultValue={user.program ?? ""}
                required
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Year level" htmlFor="yearLevel">
              <Select
                id="yearLevel"
                name="yearLevel"
                defaultValue={String(user.yearLevel ?? 1)}
              >
                {[1, 2, 3, 4, 5, 6].map((year) => (
                  <option key={year} value={year}>
                    Year {year}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Section (optional)" htmlFor="section">
              <Input
                id="section"
                name="section"
                defaultValue={user.section ?? ""}
              />
            </Field>
          </div>
        </div>
      ) : null}

      <div className="border-t border-line pt-6">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
