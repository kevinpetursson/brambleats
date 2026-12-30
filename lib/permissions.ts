import type { HelperScope, Profile, StaffLevel } from "@/lib/types";

const LEVEL_RANK: Record<StaffLevel, number> = {
  member: 0,
  helper: 1,
  lead: 2,
  admin: 3,
  owner: 4,
};

export function hasLevel(user: Profile, minimum: StaffLevel) {
  return LEVEL_RANK[user.level] >= LEVEL_RANK[minimum];
}

export function hasScope(user: Profile, scope: HelperScope) {
  if (hasLevel(user, "lead")) return true;
  return user.level === "helper" && user.scopes.includes(scope);
}

export function canReviewRecipes(user: Profile) {
  return hasScope(user, "recipe_reviewer");
}

export function canSuggestPairings(user: Profile) {
  return Boolean(user.id);
}

export function canModerateComments(user: Profile) {
  return hasScope(user, "community_moderator");
}

export function canValidateStores(user: Profile) {
  return hasScope(user, "store_steward");
}

export function canSupportLookup(user: Profile) {
  return hasScope(user, "support_helper");
}

export function canAssignHelperScopes(user: Profile) {
  return hasLevel(user, "lead");
}

export function canManagePeople(user: Profile) {
  return hasLevel(user, "admin");
}

export function canManageAdmins(user: Profile) {
  return user.level === "owner";
}

export function canChangeSiteSettings(user: Profile) {
  return user.level === "owner";
}

export function staffLinks(user: Profile) {
  const links: { href: string; label: string }[] = [];
  if (canReviewRecipes(user)) {
    links.push({ href: "/kitchen/recipes", label: "Recipe review" });
  }
  if (canModerateComments(user)) {
    links.push({ href: "/kitchen/comments", label: "Comment review" });
  }
  if (canValidateStores(user)) {
    links.push({ href: "/kitchen/stores", label: "Store review" });
  }
  if (canSupportLookup(user)) {
    links.push({ href: "/kitchen/support", label: "Support lookup" });
  }
  if (canAssignHelperScopes(user)) {
    links.push({ href: "/kitchen/scopes", label: "Assign helper scopes" });
  }
  if (canManagePeople(user)) {
    links.push({ href: "/kitchen/people", label: "People" });
  }
  if (canChangeSiteSettings(user)) {
    links.push({ href: "/kitchen/site", label: "Site settings" });
  }
  return links;
}

export const SCOPE_LABELS: Record<HelperScope, string> = {
  recipe_reviewer: "Recipe reviewer",
  community_moderator: "Community moderator",
  store_steward: "Store steward",
  support_helper: "Support helper",
};

export const LEVEL_LABELS: Record<StaffLevel, string> = {
  member: "Member",
  helper: "Helper",
  lead: "Lead",
  admin: "Admin",
  owner: "Owner",
};
