---
title: "Faster Collision Toggling in Unreal Engine"
categories:
    - "Performance & Optimization"
    - "C++ Programming"
tags:
    - "cpu-optimization"
    - "collision"
    - "chaos-physics"
    - "memory"
    - "profiling"
date: 17-12-2026
last_modified_at: 17-12-2026
ue_version: "5.8"
ue_available_since: "5.0"
coverImage:
---

Toggling collision on hundreds of enemies can quickly become expensive in Unreal Engine. Calling `SetCollisionEnabled()` to disable and re-enable collision will destroy and recreate the underlying physics state, even when you only need collision for a few frames.

Since UE 5.0, we can use `SetPhysicsDisabled()` to temporarily remove physics bodies from Chaos simulation while keeping their physics state allocated. This avoids much of the overhead of recreating those bodies when we need them again.

In [Far Far West](/unreal-engine-optimization-farfarwest/), we use this to keep enemy hitboxes disabled unless there is a nearby player projectiles that could hit them.

{: .notice--info }
Note: An implementation example is available in [Project Orion](/unreal-engine-sample-game-action-roguelike/), which you can browse on GitHub ([Direct Link](https://github.com/tomlooman/ActionRoguelike/blob/master/Source/ActionRoguelike/Projectiles/RogueProjectilesSubsystem.cpp#L419)). In Orion, the enemy skeletal mesh collision is turned ON only when a projectile is nearby.

<!-- TODO: IMAGE OF FAR FAR WEST ENEMIES GETTING HIT -->

## Faster Skeletal Mesh Collision Toggling
A powerful optimization for your enemies is to more strictly manage active collision and physics data on the Skeletal Mesh primitive shapes. For example, in Far Far West, we turn off all Skeletal Mesh collision primitives (the capsule remains active) unless there is a player owned projectile in flight that might hit the enemy. You can toggle this on Skeletal Meshes through `SkelMeshComponent->SetAllBodiesBelowPhysicsDisabled(..)`. If you supply `NAME_None` as the bone, it's applied on ALL physics bodies. This function calls `SetPhysicsDisabled` internally on each `BodyInstance`.

To further optimize the GameThread collision updates, consider setting `KinematicBonesUpdateType = EKinematicBonesUpdateToPhysics::SkipAllBones` while disabling collision to further avoid overhead of updating kinematic bone transforms while that won't be used. Re-enabling the collision automatically triggers a kinematic bone transform update. Don't forget to set restore to its default (eg. `EKinematicBonesUpdateToPhysics::SkipSimulatingBones`).

{: .notice--info }
**Blueprint Note:** "Set All Bodies Below Physics Disabled" is available in Blueprint to toggle this on Skeletal Meshes. There is no equivalent for Static Meshes, but you could expose this yourself with a bit of C++.

## Faster Static Mesh Collision Toggling
For movable Static Meshes you call `SetPhysicsDisabled()` on the Component's `BodyInstance` (the object holding collision data). For example: `MeshComp->BodyInstance.SetPhysicsDisabled(true)`.

## Even Finer-grained Control over Shapes
My original inspiration for this optimization came from [Fast Chaos Collision Toggling](https://voithos.io/articles/fast-chaos-collision-toggling/) by Voithos. His approach disables collision queries and simulation collision on individual shapes, offering finer-grained control.

`SetPhysicsDisabled()` goes a step further by removing the entire physics body from active simulation and the spatial acceleration structure. This is particularly useful in our use case for Far Far West, where enemy hitboxes remain disabled most of the time.
## What are the Performance gains?
<!-- TODO: relative numbers between FFW original and new. and less GC generated -->

## Verifying in Chaos Visual Debugger
Once again, Chaos Visual Debugger (CVD) is super powerful tool to visualize what is going on with the collision and physics data around the player.

<!-- SCREENSHOT OF CVD with enemy, show the toggle for disabled particles -->

One particular bug I solved using CVD was that collision stayed behind in the original location and could still be queried by using Voithos's proposed fast collision toggle. You could see it remain at the disabled location and could still be hit by shooting in that area, which is of course a huge issue for our use case of disabling collision on the enemies.

## References
- [Fast Chaos Collision Toggling](https://voithos.io/articles/fast-chaos-collision-toggling/) The original inspiration, which this article attempts to improve on by using built-in functionality.