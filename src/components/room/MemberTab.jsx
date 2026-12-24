
import EmptyState from "../general/EmptyState";
import ProfileCircle from "../profile/ProfileCircle";
import RoomSectionHeading from "./RoomSectionHeading";
import styles from "../../styles/style";

function MemberTab({ collection }) {
  const owner = collection?.profile;
  const ownerId = owner?.id;

  const members = (collection?.roles ?? []).filter(
    (member) =>
      member?.profile?.id &&
      member.profile.id !== ownerId
  );

  const roles = [
    ...members,
    ...(ownerId ? [{ role: "owner", profile: owner }] : []),
  ].sort((a, b) => {
    if (a.role === "owner") return -1;
    if (b.role === "owner") return 1;

    return String(a.role || "member").localeCompare(
      String(b.role || "member")
    );
  });

  return (
    <section
      className={[
        "pt-8",
        styles.pageShell.body,
      ]
        .filter(Boolean)
        .join(" ")}
    >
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
