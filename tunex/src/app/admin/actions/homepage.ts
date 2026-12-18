"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type HomepageSection = {
  id: string;
  section_type: "hero_banner" | "featured_songs" | "trending" | "recommended" | "new_releases" | "explore" | "artists" | "albums" | "official_playlists" | "custom";
  title: string;
  subtitle?: string;
  content_config: Record<string, unknown>;
  priority: number;
  status: "active" | "inactive";
  layout_config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export async function getHomepageSections() {
  try {
    const { data, error } = await supabaseAdmin
      .from("homepage_sections")
      .select("*")
      .order("priority", { ascending: true });

    if (error) throw error;

    return (data || []) as HomepageSection[];
  } catch (error) {
    console.error("Failed to fetch homepage sections:", error);
    throw error;
  }
}

export async function getHomepageSectionById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("homepage_sections")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as HomepageSection;
  } catch (error) {
    console.error("Failed to fetch homepage section:", error);
    throw error;
  }
}

export async function createHomepageSection(section: Partial<HomepageSection>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("homepage_sections")
      .insert({
        section_type: section.section_type,
        title: section.title,
        subtitle: section.subtitle,
        content_config: section.content_config || {},
        priority: section.priority || 0,
        status: section.status || "active",
        layout_config: section.layout_config || {},
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/homepage");
    revalidatePath("/");

    return data as HomepageSection;
  } catch (error) {
    console.error("Failed to create homepage section:", error);
    throw error;
  }
}

export async function updateHomepageSection(id: string, section: Partial<HomepageSection>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("homepage_sections")
      .update({
        section_type: section.section_type,
        title: section.title,
        subtitle: section.subtitle,
        content_config: section.content_config,
        priority: section.priority,
        status: section.status,
        layout_config: section.layout_config,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/homepage");
    revalidatePath("/");

    return data as HomepageSection;
  } catch (error) {
    console.error("Failed to update homepage section:", error);
    throw error;
  }
}

export async function deleteHomepageSection(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("homepage_sections")
      .delete()
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/homepage");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete homepage section:", error);
    throw error;
  }
}

export async function reorderHomepageSections(sections: { id: string; priority: number }[]) {
  try {
    for (const section of sections) {
      await supabaseAdmin
        .from("homepage_sections")
        .update({ priority: section.priority })
        .eq("id", section.id);
    }

    revalidatePath("/admin/homepage");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to reorder homepage sections:", error);
    throw error;
  }
}

export async function toggleHomepageSectionStatus(id: string, status: "active" | "inactive") {
  try {
    const { data, error } = await supabaseAdmin
      .from("homepage_sections")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/homepage");
    revalidatePath("/");

    return data as HomepageSection;
  } catch (error) {
    console.error("Failed to toggle homepage section status:", error);
    throw error;
  }
}

export async function updateSectionContent(id: string, contentConfig: Record<string, unknown>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("homepage_sections")
      .update({ content_config: contentConfig })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/homepage");
    revalidatePath("/");

    return data as HomepageSection;
  } catch (error) {
    console.error("Failed to update section content:", error);
    throw error;
  }
}

export async function getActiveHomepageSections() {
  try {
    const { data, error } = await supabaseAdmin
      .from("homepage_sections")
      .select("*")
      .eq("status", "active")
      .order("priority", { ascending: true });

    if (error) throw error;

    return (data || []) as HomepageSection[];
  } catch (error) {
    console.error("Failed to fetch active homepage sections:", error);
    return [];
  }
}
