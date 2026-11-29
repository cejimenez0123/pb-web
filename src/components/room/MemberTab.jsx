
import RoomSectionHeading from "./RoomSectionHeading";
import EmptyState from "../general/EmptyState";
// import styles from "../../styles/style";
import styles from "../../styles/style";
import ProfileCircle from "../profile/ProfileCircle";

function MemberTab({ collection }) {
  const ownerId = collection?.profile?.id;

  const roles = [
    ...(collection?.roles ?? []).filter(
      (member) => member?.profile?.id && member.profile.id !== ownerId
    ),
    ...(collection?.profile
      ? [{ role: "owner", profile: collection.profile }]
      : []),
  ].sort((a, b) => {
    if (a.role === "owner") return -1;
    if (b.role === "owner") return 1;

    return String(a.role || "").localeCompare(
      String(b.role || "")
    );
  });

  return (
    <section className={["pt-8", styles.pageShell.body].filter(Boolean).join(" ")}>
      <RoomSectionHeading
        eyebrow="People"
        title="Members"
        description="People with a role in this room."
      />

      {roles.length > 0 ? (
        <div
          className="
            mt-6
            divide-y divide-card-border
            border-y border-card-border
            dark:divide-white/10
            dark:border-white/10
          "
        >
          {roles.map((member) => (
            <div
              key={member.profile.id}
              className="
                my-2 flex w-[100%] items-center
                justify-between gap-4 rounded-2xl py-4
                transition-colors
                hover:bg-black/[0.02]
                dark:hover:bg-white/[0.03]
                sm:px-8
              "
            >
              <ProfileCircle
                profile={member.profile}
                includeUsername
                size="large"
              />

              <span
                className="
                  shrink-0 text-xs capitalize
                  text-text-secondary dark:text-gray-300
                "
              >
                {member.role || "Member"}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6">
          <EmptyState description="No members yet." />
        </div>
      )}
    </section>
  );
}

export default MemberTab;
