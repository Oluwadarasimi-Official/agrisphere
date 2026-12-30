import CommunityFeed from "./CommunityFeed";

const TABS = ["foryou", "following", "farmers", "questions"];

/** /community — server wrapper reads ?tab= so the client feed never needs useSearchParams. */
export default function CommunityPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const tab = TABS.includes(searchParams.tab ?? "") ? searchParams.tab! : "foryou";
  return <CommunityFeed key={tab} initialTab={tab} />;
}
