import { Expertise } from "@/components";
import { fetchGitHubExpertise } from "@/lib/github";

export const revalidate = 120;

export default async function ExpertisePage() {
  const items = await fetchGitHubExpertise();

  return (
    <>
      <Expertise initialItems={items} />
    </>
  );
}
