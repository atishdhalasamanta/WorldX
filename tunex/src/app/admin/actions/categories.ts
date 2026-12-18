"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  color: string;
  gradient_from: string;
  gradient_to: string;
  cover_url?: string;
  cover_storage_path?: string;
  parent_id?: string;
  item_count: number;
  is_featured: boolean;
  priority: number;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

export type CategoryFilters = {
  search?: string;
  status?: Category["status"];
  featured?: boolean;
  parent_id?: string;
};

export async function getCategories(filters: CategoryFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("categories")
      .select("*")
      .order("priority", { ascending: true });

    if (filters.search) {
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.featured !== undefined) {
      query = query.eq("is_featured", filters.featured);
    }

    if (filters.parent_id) {
      query = query.eq("parent_id", filters.parent_id);
    } else if (filters.parent_id === null) {
      query = query.is("parent_id", null);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as Category[];
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    throw error;
  }
}

export async function getCategoryById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as Category;
  } catch (error) {
    console.error("Failed to fetch category:", error);
    throw error;
  }
}

export async function getCategoryBySlug(slug: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .eq("slug", slug)
      .single();

    if (error) throw error;

    return data as Category;
  } catch (error) {
    console.error("Failed to fetch category by slug:", error);
    throw error;
  }
}

export async function createCategory(category: Partial<Category>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .insert({
        name: category.name,
        slug: category.slug || category.name?.toLowerCase().replace(/\s+/g, "-"),
        description: category.description,
        icon: category.icon,
        color: category.color || "#0ea5e9",
        gradient_from: category.gradient_from || "#0ea5e9",
        gradient_to: category.gradient_to || "#7c3aed",
        cover_url: category.cover_url,
        cover_storage_path: category.cover_storage_path,
        parent_id: category.parent_id,
        item_count: 0,
        is_featured: category.is_featured || false,
        priority: category.priority || 0,
        status: category.status || "active",
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/categories");
    revalidatePath("/");

    return data as Category;
  } catch (error) {
    console.error("Failed to create category:", error);
    throw error;
  }
}

export async function updateCategory(id: string, category: Partial<Category>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .update({
        name: category.name,
        slug: category.slug,
        description: category.description,
        icon: category.icon,
        color: category.color,
        gradient_from: category.gradient_from,
        gradient_to: category.gradient_to,
        cover_url: category.cover_url,
        cover_storage_path: category.cover_storage_path,
        parent_id: category.parent_id,
        is_featured: category.is_featured,
        priority: category.priority,
        status: category.status,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/categories");
    revalidatePath("/");

    return data as Category;
  } catch (error) {
    console.error("Failed to update category:", error);
    throw error;
  }
}

export async function deleteCategory(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("categories")
      .delete()
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/categories");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete category:", error);
    throw error;
  }
}

export async function bulkFeatureCategories(ids: string[], featured: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("categories")
      .update({ is_featured: featured })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/categories");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk feature categories:", error);
    throw error;
  }
}

export async function bulkUpdateCategoryStatus(ids: string[], status: Category["status"]) {
  try {
    const { error } = await supabaseAdmin
      .from("categories")
      .update({ status })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/categories");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk update category status:", error);
    throw error;
  }
}

export async function setCategoryPriority(id: string, priority: number) {
  return updateCategory(id, { priority });
}

export async function getSubCategories(parentId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .eq("parent_id", parentId)
      .order("priority", { ascending: true });

    if (error) throw error;

    return (data || []) as Category[];
  } catch (error) {
    console.error("Failed to fetch subcategories:", error);
    throw error;
  }
}

export async function getTopLevelCategories() {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .is("parent_id", null)
      .order("priority", { ascending: true });

    if (error) throw error;

    return (data || []) as Category[];
  } catch (error) {
    console.error("Failed to fetch top-level categories:", error);
    throw error;
  }
}

export async function incrementCategoryItemCount(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("categories")
      .select("item_count")
      .eq("id", id)
      .single();

    if (current) {
      await supabaseAdmin
        .from("categories")
        .update({ item_count: (current.item_count || 0) + 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to increment category item count:", error);
  }
}

export async function decrementCategoryItemCount(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("categories")
      .select("item_count")
      .eq("id", id)
      .single();

    if (current && current.item_count > 0) {
      await supabaseAdmin
        .from("categories")
        .update({ item_count: current.item_count - 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to decrement category item count:", error);
  }
}
