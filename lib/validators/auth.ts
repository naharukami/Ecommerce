import { z } from "zod";

export const RegisterSchema = z.object({
  full_name: z
    .string()
    .min(3, "Full name must be at least 3 characters long")
    .regex(/^[a-zA-Z\s.]*$/, "Full name should only contain letters, spaces, and periods"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  role: z.enum(["student", "tutor"], {
    message: "Invalid role selected",
  }),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
