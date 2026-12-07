---
title: "Taking back control of Garbage Collection in Unreal Engine"
date: 2026-12-07
ue_version: "5.8"
ue_updated_version: ""
last_modified_at: 2026-12-07
permalink: /unreal-engine-garbage-collection-subsystem/
categories:
  - "Performance & Optimization"
tags:
  - "memory-management"
  - "garbage-collection"
  - "cpu-optimization"
  - "project-orion"
  - "nugget"
coverImage: ""
excerpt: "Letting Unreal’s Garbage Collection run during combat is generally a bad idea as it can hitch your game, but it happens in UE5 by default! In this short tutorial I explain how to take back control and fix your garbage collection hitches."
layout: single
---

Letting Unreal’s Garbage Collection run during combat is generally a bad idea as it can hitch your game, but it happens in UE5 by default! In this short tutorial I explain how to take back control and fix your garbage collection hitches.

Unreal doesn't understand your gameplay and just collects garbage every 60 seconds. Even in moments you may already be CPU bottlenecked, causing stutters. You are essentially gambling whether there will be CPU time available every minute, with no guarantees or checks in place. It's simple enough to fix this by tying the GC mechanism to your game state, like whether any combat is currently happening. I have included an implementation example to Orion which you can find on [GitHub: RogueGarbageCollectionSubsystem.cpp](https://github.com/tomlooman/ActionRoguelike/blob/master/Source/ActionRoguelike/Performance/RogueGarbageCollectorSubsystem.cpp).

## Controlling when Garbage Collection can run

In UE 5.8 it's easier than ever to Pause/Resume the garbage collection through `GEngine->ResumeGarbageCollection()` and `GEngine->PauseGarbageCollection()`. This internally sets a timer to eventually Resume even if you never call that yourself (defaulting to 30 seconds). There is also a "low on memory" mechanism in place to forcefully continue if necessary, by default at 300 Megabytes.

## Tying Garbage Collection to Game State

You should determine yourself what is a good or bad moment to allow running the Garbage Collector. Letting the default timer (at 61.1 seconds) decide the worst implementation you can keep, yet I fear many (indie) devs never consider changing this default behavior.

In the case of [Project Orion](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/), the mechanism is now tied to whether any of the enemies have a valid Attack Target. You can control this in a variety of ways depending on your game, including a specific GameplayTags being present on the player, or whether many enemies are currently active/fighting.

## Implementation Example

The below code sample is taken directly from Project Orion, it's a rather simple implementation, that you can adapt to your project's available game state. You may decide to further tie this in with other frame pacing mechanisms like "[deferred tasks](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/#deferred-tasks-frame-pacing)" that get their own X millisecond budget of frame time.
Orion also changes the timer of the forced Resume to 300 seconds instead of 30 seconds.

`````cpp
void URogueGarbageCollectorSubsystem::CheckIsGCAllowed()
{
	URogueGameInstance* GI = CastChecked<URogueGameInstance>(GetGameInstance());
	
	// Design Note
	// - We assume ANY enemy with a target sets the whole world into a "Combat" state, that's not neccessarily useful enough as we may still be in some kind of 'downtime' depending on the game design
	// - we may just look for a TAG in the world state, or on players, or any PAWN instead of looking for having a valid attack target.

	bool bAnyMonsterInCombat = false;
	// Ideally we check against a TAG rather than a specific object's enemy target
	for (TWeakObjectPtr<APawn> AliveMonster : GI->AliveMonsters)
	{	
		ARogueAICharacter* EnemyMonster = Cast<ARogueAICharacter>(AliveMonster.Get());
		if (EnemyMonster && IsValid(EnemyMonster->GetTargetActor()))
		{
			bAnyMonsterInCombat = true;
			break;
		}
	}
	
	if (bAnyMonsterInCombat)
	{
		GEngine->PauseGarbageCollection();
	}
	else
	{
		GEngine->ResumeGarbageCollection();
	}
}
```````

## Further Essential Optimizations

Besides improving upon this standard timer, you must profile and minimize the amount of garbage generated during gameplay! With unreal's UObject system it's easy to generate a ton of garbage by creating/destroying Actors (unless you are [pooling Actors](/unreal-engine-sample-game-action-roguelike/#object-pooling), unstreaming level sections, or various temporary objects (SFX, VFX, etc.). I talk more about how to find the source of the garbage and improving your GC performance in my '[Complete Game Optimization for Unreal Engine 5](/courses/unrealengine-optimization/)' course.