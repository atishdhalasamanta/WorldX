import { redirect } from "next/navigation";

export default function MoviesAddRedirectPage() {
  redirect("/admin/movie-songs");
}
