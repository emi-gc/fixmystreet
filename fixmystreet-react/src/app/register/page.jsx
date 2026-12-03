import { AuthPage } from "../../screens/AccountPages.jsx";

export default async function Page({ searchParams }) {
  const { returnTo } = await searchParams;
  return <AuthPage key="register" register returnTo={returnTo} />;
}
