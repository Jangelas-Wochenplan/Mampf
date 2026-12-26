import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { recipeImageStoragePath } from "../lib/recipe-images";
import {
  createSignedImageUrlMap,
  SIGNED_IMAGE_REFRESH_INTERVAL_MS,
} from "../lib/signed-image-urls";
import type { PantryItem, Recipe } from "../types";

export function useSignedWorkspaceImages({
  client,
  householdId,
  recipeBucket,
  pantryBucket,
  recipes,
  setRecipes,
  pantryItems,
  setPantryItems,
  onError,
}: {
  client: SupabaseClient | null;
  householdId: string | undefined;
  recipeBucket: string;
  pantryBucket: string;
  recipes: Recipe[];
  setRecipes: Dispatch<SetStateAction<Recipe[]>>;
  pantryItems: PantryItem[];
  setPantryItems: Dispatch<SetStateAction<PantryItem[]>>;
  onError: (error: unknown) => void;
}) {
  const recipesRef = useRef(recipes);
  const pantryItemsRef = useRef(pantryItems);
  const onErrorRef = useRef(onError);
  recipesRef.current = recipes;
  pantryItemsRef.current = pantryItems;
  onErrorRef.current = onError;

  useEffect(() => {
    if (!client || !householdId) return;
    let active = true;
    const refreshSignedImages = async () => {
      try {
        const recipePaths = recipesRef.current
          .map((recipe) => recipe.image_storage_path ?? recipeImageStoragePath(recipe.image_url))
          .filter((path): path is string => Boolean(path));
        const pantryPaths = pantryItemsRef.current
          .map((item) => item.image_path)
          .filter((path): path is string => Boolean(path));
        const [recipeUrls, pantryUrls] = await Promise.all([
          createSignedImageUrlMap(client.storage.from(recipeBucket), recipePaths),
          createSignedImageUrlMap(client.storage.from(pantryBucket), pantryPaths),
        ]);
        if (!active) return;
        setRecipes((current) => current.map((recipe) => {
          const path = recipe.image_storage_path ?? recipeImageStoragePath(recipe.image_url);
          return path && recipeUrls.has(path)
            ? { ...recipe, image_url: recipeUrls.get(path)!, image_storage_path: path }
            : recipe;
        }));
        setPantryItems((current) => current.map((item) => (
          item.image_path && pantryUrls.has(item.image_path)
            ? { ...item, image_url: pantryUrls.get(item.image_path)! }
            : item
        )));
      } catch (reason) {
        if (active) onErrorRef.current(reason);
      }
    };
    const timer = window.setInterval(() => void refreshSignedImages(), SIGNED_IMAGE_REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [client, householdId, pantryBucket, recipeBucket, setPantryItems, setRecipes]);
}
