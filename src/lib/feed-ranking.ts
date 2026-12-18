export interface InterestSignalRow {
  signal_kind: "species" | "breed" | "author" | "city" | "topic";
  signal_value: string;
  weight: number;
}

export interface RankableFeedPost {
  id: string;
  postType?: "feed" | "reel";
  authorKind: "pet" | "provider";
  targetId: string;
  followedByMe: boolean;
  petSpecies?: string | null;
  petBreed?: string | null;
  providerCity?: string | null;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
}

export interface UserTasteProfile {
  ownPetSpecies: string[];
  ownPetBreeds: string[];
  followedSpecies: string[];
  followedBreeds: string[];
  followedCities: string[];
  signals: InterestSignalRow[];
}

function norm(val?: string | null): string {
  return (val ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Motor de recomendação "Para seu Pet" (For You):
 * Combina afinidade com perfis seguidos, perfis parecidos (mesma espécie/raça/cidade),
 * sinais de interesse salvos no banco (curtidas, comentários, salvos, follows),
 * engajamento e recência.
 */
export function scorePostForUser(
  post: RankableFeedPost,
  taste: UserTasteProfile
): { score: number; reason: string } {
  let score = 0;
  let reason = "Em alta na AXPET";

  const species = norm(post.petSpecies);
  const breed = norm(post.petBreed);
  const city = norm(post.providerCity);
  const authorKey = `${post.authorKind}:${post.targetId}`;

  // 1. Perfil seguido diretamente
  if (post.followedByMe) {
    score += 42;
    reason = "Seguindo";
  }

  // 2. Perfis parecidos com quem o usuário segue
  if (!post.followedByMe) {
    if (breed && taste.followedBreeds.includes(breed)) {
      score += 32;
      reason = "Parecido com quem você segue";
    } else if (species && taste.followedSpecies.includes(species)) {
      score += 24;
      reason = "Parecido com quem você segue";
    } else if (city && taste.followedCities.includes(city)) {
      score += 18;
      reason = "Perto dos perfis que você segue";
    }
  }

  // 3. Combina com os pets do próprio tutor
  if (breed && taste.ownPetBreeds.includes(breed)) {
    score += 28;
    if (reason === "Em alta na AXPET") reason = "Combina com seu pet";
  } else if (species && taste.ownPetSpecies.includes(species)) {
    score += 20;
    if (reason === "Em alta na AXPET") reason = "Combina com seu pet";
  }

  // 4. Sinais aprendidos por interações (curtir, comentar, salvar, seguir)
  for (const sig of taste.signals) {
    const w = Math.min(40, Math.max(0, Number(sig.weight) || 0));
    if (sig.signal_kind === "author" && sig.signal_value === authorKey) {
      score += w * 2.2;
    } else if (sig.signal_kind === "breed" && breed && sig.signal_value === breed) {
      score += w * 1.8;
      if (reason === "Em alta na AXPET") reason = "Baseado nos seus interesses";
    } else if (sig.signal_kind === "species" && species && sig.signal_value === species) {
      score += w * 1.4;
      if (reason === "Em alta na AXPET") reason = "Baseado nos seus interesses";
    } else if (sig.signal_kind === "city" && city && sig.signal_value === city) {
      score += w * 1.2;
    }
  }

  // 5. Engajamento orgânico + pequeno boost para vídeos/Reels
  const engagement =
    Math.min(50, post.likesCount * 1.5 + post.commentsCount * 2.5) +
    (post.postType === "reel" ? 6 : 0);
  score += engagement;

  // 6. Decaimento temporal suave (conteúdo recente sobe, antigo desce devagar)
  const ageHours = Math.max(
    0,
    (Date.now() - new Date(post.createdAt).getTime()) / (1000 * 60 * 60)
  );
  const freshnessBoost = Math.max(0, 30 - ageHours * 0.35);
  score += freshnessBoost;

  return { score: Math.round(score * 100) / 100, reason };
}
