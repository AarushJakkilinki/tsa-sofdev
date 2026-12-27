/*
  friends.js: send, accept, decline and remove friends.

  How one friendship moves along:

    (nothing) --send--> pending --accept--> accepted
                           |                   |
                        decline              remove
                           v                   v
                       (deleted)           (deleted)

  Each friendship is saved as { id, from, to, status }, where from and to are
  the ids of the two people.
*/
import { randomUUID } from "node:crypto";
import { readAccounts, updateAccounts } from "./storage.js";
import { HttpError } from "./http.js";
import { limitAttempts } from "./security.js";
import { sameName } from "./accounts.js";

// True when a friendship is between these two people, in either direction.
const isBetween = (item, a, b) => (item.from === a && item.to === b) || (item.from === b && item.to === a);

// GET /api/friends returns three lists for the Community page.
export async function listFriends({ user }) {
  const { users, friendships } = await readAccounts();
  const people = new Map(users.map(item => [item.id, item]));
  // Describes the OTHER person. A friend is identified by user id, and a
  // request by request id.
  const describe = (item, useRequestId) => {
    const other = people.get(item.from === user.id ? item.to : item.from);
    return { id: useRequestId ? item.id : other.id, name: other.name, username: other.username };
  };
  const mine = friendships.filter(item => item.from === user.id || item.to === user.id);
  const pending = mine.filter(item => item.status === "pending");
  return {
    friends: mine.filter(item => item.status === "accepted").map(item => describe(item, false))
      .sort((a, b) => a.name.localeCompare(b.name)),
    incoming: pending.filter(item => item.to === user.id).map(item => describe(item, true)),
    outgoing: pending.filter(item => item.from === user.id).map(item => describe(item, true))
  };
}

// POST /api/friend-requests with { username }
export async function sendRequest({ user, body }) {
  limitAttempts(`friend:${user.id}`, 30);
  const username = String(body.username ?? "").trim().replace(/^@/, "");
  await updateAccounts(({ users, friendships }) => {
    // Step 1: find the person, ignoring capital letters.
    const friend = users.find(item => sameName(item.username, username));
    if (!friend) throw new HttpError(404, "No CodeUp user has that username.");
    if (friend.id === user.id) throw new HttpError(400, "You can't add yourself as a friend.");
    // Step 2: explain if these two are already connected.
    const existing = friendships.find(item => isBetween(item, user.id, friend.id));
    if (existing?.status === "accepted") {
      throw new HttpError(409, `You and @${friend.username} are already friends.`);
    }
    if (existing) {
      throw new HttpError(409, existing.from === friend.id
        ? `@${friend.username} already sent you a request. Accept it below.`
        : `You already sent @${friend.username} a request.`);
    }
    // Step 3: save the request.
    friendships.push({ id: randomUUID(), from: user.id, to: friend.id, status: "pending" });
  });
  return { success: true };
}

// POST /api/friend-requests/:id/respond with { status: "accepted" | "rejected" }
export async function respondToRequest({ user, body, id }) {
  if (!["accepted", "rejected"].includes(body.status)) throw new HttpError(400, "Choose accept or decline.");
  await updateAccounts(accounts => {
    // "to is me" means nobody can accept a request on another's behalf.
    const request = accounts.friendships.find(item =>
      item.id === id && item.to === user.id && item.status === "pending");
    if (!request) throw new HttpError(404, "That friend request is no longer waiting.");
    if (body.status === "accepted") request.status = "accepted";
    else accounts.friendships = accounts.friendships.filter(item => item !== request);
  });
  return { success: true };
}

// DELETE /api/friends/:id where id is the friend's user id
export async function removeFriend({ user, id }) {
  await updateAccounts(accounts => {
    const friendship = accounts.friendships.find(item =>
      item.status === "accepted" && isBetween(item, user.id, id));
    if (!friendship) throw new HttpError(404, "That person is not on your friends list.");
    accounts.friendships = accounts.friendships.filter(item => item !== friendship);
  });
  return { success: true };
}
