import {
  syncPass,
  getPass,
  type PassletMember,
  type PassletShop,
  type PassletPass,
} from "./passlet";

export type { PassletMember, PassletShop, PassletPass };

export async function issuePass(
  member: PassletMember,
  shop: PassletShop
): Promise<PassletPass> {
  return syncPass(member, shop);
}

export async function updatePass(
  member: PassletMember,
  shop: PassletShop
): Promise<PassletPass> {
  return syncPass(member, shop);
}

export async function getPassUrl(passId: string): Promise<PassletPass> {
  return getPass(passId);
}
