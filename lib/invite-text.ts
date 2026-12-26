// People paste the whole message Josh sent ("Here's the link… Password: 9M9-JTS") into the password box. Keep just the
// password. Anything else is left exactly as typed.
export function justThePassword(typed: string): string {
  const m = /password\s*:?\s*([a-z0-9]{3}[\s-]?[a-z0-9]{3})(?![a-z0-9])/i.exec(typed);
  return m ? m[1] : typed;
}
