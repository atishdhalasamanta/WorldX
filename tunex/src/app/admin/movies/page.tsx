import { redirect } from "next/navigation";

export default function MoviesRedirectPage() {
  redirect("/admin/movie-songs");
}
