import ConfirmationPage from "../../screens/ConfirmationPage.jsx";

export default async function Page({ searchParams }) {
  const { merged, count } = await searchParams;
  const reportCount = typeof count === "string" && /^\d+$/.test(count) ? Number(count) : 0;

  return <ConfirmationPage merged={merged === "1"} reportCount={reportCount} />;
}
