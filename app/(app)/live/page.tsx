import { redirect } from "next/navigation";

/** Going live now happens from each night's card on Plan; the running game itself is at /live/game. */
export default function LivePage() {
  redirect("/plan");
}
