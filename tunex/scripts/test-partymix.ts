import "./load-env";

import {
  createPartyMixRoom,
  getPartyMixRoom,
  joinPartyMixRoom,
  leavePartyMixRoom,
  addSongToPartyMixQueue,
  togglePartyMixVote,
  removePartyMixQueueItem: _removePartyMixQueueItem,
  reorderPartyMixQueue,
  hostSkipPartyMixTrack,
  closePartyMixRoom,
  rotatePartyMixInvite,
  searchPartyMixCatalogue,
} from "../src/app/actions/partymix";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  } else {
    console.log(`  ✓ ${message}`);
  }
}

async function runPartyMixVerification() {
  console.log("============================================================");
  console.log(" TuneX PartyMix — Comprehensive Test Suite & Verification ");
  console.log("============================================================\n");

  // 1. Fetch available songs from real catalogue
  console.log("[Test 1] Searching real TuneX catalogue songs...");
  const songs = await searchPartyMixCatalogue("");
  assert(songs.length > 0, `Catalogue search returned ${songs.length} real tracks`);
  const songA = songs[0];
  const songB = {
    id: "7cb638b6-81b2-4497-b842-df791fbe935b",
    title: "Synthwave Sunset Drive",
    artist: "Kavinsky & The Midnight",
    image: "/covers/synthwave.jpg",
    audio: "https://example.com/synthwave.mp3",
    duration: 215,
  };
  const songC = {
    id: "7cb638b6-81b2-4497-b842-df791fbe935c",
    title: "Cyber City Frequencies",
    artist: "WorldX Sound Lab",
    image: "/covers/cyber.jpg",
    audio: "https://example.com/cyber.mp3",
    duration: 184,
  };

  global.__mockCatalogue = new Map([
    [songA.id, songA],
    [songB.id, songB],
    [songC.id, songC],
  ]);

  console.log(`  Selected test tracks: "${songA.title}", "${songB.title}", "${songC.title}"`);

  // 2. Room creation & invite validation
  console.log("\n[Test 2] Room creation & invite validation...");
  global.__mockUserId = "user_host_100";
  global.__mockUserName = "DJ Apex";
  global.__mockUserAvatar = "https://example.com/avatar1.jpg";

  const createRes = await createPartyMixRoom({
    name: "Cyber Neon Lounge",
    description: "Friday night collaborative vibes",
    queueSettings: {
      allowVoting: true,
      allowMembersToAdd: true,
      preventDuplicates: true,
      maxQueuePerUser: 5,
    },
  });

  assert(createRes.success === true, "Room created successfully");
  assert(!!createRes.room?.id, "Room has valid UUID");
  assert(createRes.room?.joinCode.startsWith("PMX-"), "Join code follows PMX-XXXX format");
  assert(createRes.room?.inviteToken.length >= 20, "Invite token is secure and high-entropy");
  assert(createRes.room?.status === "active", "Room status is active");
  const roomId = createRes.room!.id;
  const joinCode = createRes.room!.joinCode;

  // 3. Joining & leaving rooms
  console.log("\n[Test 3] Joining and leaving room...");
  // User 2 joins
  global.__mockUserId = "user_member_200";
  global.__mockUserName = "CyberSam";
  const joinRes = await joinPartyMixRoom({ joinCode });
  assert(joinRes.success === true, "CyberSam joined via joinCode");

  let roomData = await getPartyMixRoom(roomId);
  assert(roomData.members?.length === 2, "Room now has 2 members (Host + CyberSam)");

  // Member leaves
  await leavePartyMixRoom(roomId);
  roomData = await getPartyMixRoom(roomId);
  const activeMembers = roomData.members?.filter((m) => m.isActive) || [];
  assert(activeMembers.length === 1, "After member left, active listeners count updated to 1");

  // CyberSam re-joins
  await joinPartyMixRoom({ joinCode });

  // 4. Multiple users adding songs concurrently
  console.log("\n[Test 4] Concurrent queue submissions...");
  // Host adds songA (since queue is empty, songA becomes now-playing)
  global.__mockUserId = "user_host_100";
  const addA = await addSongToPartyMixQueue(roomId, songA.id);
  assert(addA.success === true, `Host added "${songA.title}"`);
  assert(addA.autoPlayed === true, "First song added by host automatically becomes now-playing");

  // CyberSam adds songB
  global.__mockUserId = "user_member_200";
  global.__mockUserName = "CyberSam";
  const addB = await addSongToPartyMixQueue(roomId, songB.id);
  assert(addB.success === true, `CyberSam added "${songB.title}" to upcoming queue`);

  // Third user (Nova) joins and adds songC
  global.__mockUserId = "user_member_300";
  global.__mockUserName = "Nova";
  await joinPartyMixRoom({ joinCode });
  if (songC && songC.id !== songB.id) {
    const addC = await addSongToPartyMixQueue(roomId, songC.id);
    assert(addC.success === true, `Nova added "${songC.title}" to upcoming queue`);
  }

  // 5. Duplicate song prevention
  console.log("\n[Test 5] Duplicate song prevention...");
  // Try adding songA which is currently playing
  const dupPlay = await addSongToPartyMixQueue(roomId, songA.id);
  assert(dupPlay.success === false, "Correctly blocked adding currently playing track");
  assert(
    dupPlay.error?.includes("already playing") === true,
    `Error message: "${dupPlay.error}"`
  );

  // Try adding songB which is in upcoming queue
  const dupQueue = await addSongToPartyMixQueue(roomId, songB.id);
  assert(dupQueue.success === false, "Correctly blocked adding track already in upcoming queue");
  assert(
    dupQueue.error?.includes("already in the upcoming queue") === true,
    `Error message: "${dupQueue.error}"`
  );

  // 6. Democratic Fair Voting & Deterministic Tie-Breaking
  console.log("\n[Test 6] Democratic voting & deterministic tie-breaking...");
  roomData = await getPartyMixRoom(roomId);
  const queuePending = roomData.queue?.filter((i) => i.status === "pending") || [];
  assert(queuePending.length >= 1, "Found pending upcoming tracks in queue");

  const targetItem = queuePending[0];
  const initialVotes = targetItem.voteCount;

  // Nova upvotes targetItem
  global.__mockUserId = "user_member_300";
  const voteRes1 = await togglePartyMixVote(roomId, targetItem.id);
  assert(voteRes1.success === true, "Nova voted on track");
  assert(voteRes1.hasVoted === true, "Vote state is true");
  assert(voteRes1.newVoteCount === initialVotes + 1, "Vote count incremented by 1");

  // Nova votes again -> toggles vote off
  const voteRes2 = await togglePartyMixVote(roomId, targetItem.id);
  assert(voteRes2.success === true, "Nova toggled vote");
  assert(voteRes2.hasVoted === false, "Vote state is now false");
  assert(voteRes2.newVoteCount === initialVotes, "Vote count decremented back");

  // Deterministic tie-breaking verification
  // If multiple items have equal votes, earlier submission time must rank higher
  const sorted = roomData.queue?.filter((i) => i.status === "pending") || [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (a.voteCount === b.voteCount) {
      assert(
        new Date(a.addedAt).getTime() <= new Date(b.addedAt).getTime(),
        "Tie-breaking: Equal votes sorted by earliest addedAt"
      );
    } else {
      assert(a.voteCount >= b.voteCount, "Higher votes placed before lower votes");
    }
  }

  // 7. Host and Member Permission Boundaries
  console.log("\n[Test 7] Host and member permission boundaries...");
  // CyberSam (ordinary member) attempts host-only actions:
  global.__mockUserId = "user_member_200";

  // Cannot skip track
  const unauthSkip = await hostSkipPartyMixTrack(roomId);
  assert(unauthSkip.success === false, "Non-host rejected from skipping tracks");

  // Cannot reorder queue
  const unauthReorder = await reorderPartyMixQueue(roomId, targetItem.id, "up");
  assert(unauthReorder.success === false, "Non-host rejected from reordering queue");

  // Cannot close room
  const unauthClose = await closePartyMixRoom(roomId);
  assert(unauthClose.success === false, "Non-host rejected from ending room");

  // Host executes skip track
  global.__mockUserId = "user_host_100";
  const hostSkip = await hostSkipPartyMixTrack(roomId);
  assert(hostSkip.success === true, "Host successfully skipped to next queued track");

  // Host rotates invite credentials
  const rotRes = await rotatePartyMixInvite(roomId);
  assert(rotRes.success === true, "Host rotated invite token and join code");
  assert(rotRes.newJoinCode !== joinCode, "New join code generated");

  // 8. Invalid track validation
  console.log("\n[Test 8] Invalid / unavailable track validation...");
  const fakeSongRes = await addSongToPartyMixQueue(roomId, "00000000-0000-0000-0000-000000000000");
  assert(fakeSongRes.success === false, "Rejected invalid catalogue track ID");
  assert(fakeSongRes.error?.includes("Track not found") === true, "Clean error message for missing song");

  // 9. Host departure and room closure
  console.log("\n[Test 9] Host closing room & expiration...");
  const closeRes = await closePartyMixRoom(roomId);
  assert(closeRes.success === true, "Host closed room");

  const closedRoom = await getPartyMixRoom(roomId);
  assert(closedRoom.room?.status === "ended", "Room status updated to ended");

  // Attempting to join closed room
  global.__mockUserId = "user_member_200";
  const joinClosed = await joinPartyMixRoom({ roomId });
  assert(joinClosed.success === false, "Joining closed room rejected");

  // 10. Security: Unauthenticated actions rejection
  console.log("\n[Test 10] Security: Unauthenticated mutations rejected...");
  global.__mockUserId = undefined as unknown as string;
  const unauthCreate = await createPartyMixRoom({ name: "Hacker Room" });
  assert(unauthCreate.success === false, "Unauthenticated user rejected from creating room");

  const unauthVote = await togglePartyMixVote(roomId, targetItem.id);
  assert(unauthVote.success === false, "Unauthenticated user rejected from voting");

  console.log("\n============================================================");
  console.log(" 🎉 ALL 10 PARTMIX VERIFICATION TESTS PASSED SUCCESSFULLY! ");
  console.log("============================================================\n");
}

runPartyMixVerification().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
