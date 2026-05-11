import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return <SignIn appearance={{ elements: { card: "shadow-none border" } }} />;
}
