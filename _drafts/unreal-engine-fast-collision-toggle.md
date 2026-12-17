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
---

The default way of toggling collision or physics in Unreal Engine is slow and wasteful as it the engine does not know whether you will need the physics data again and just throw out of memory. That means you need to recreate the physics shapes and add it back into Chaos Physics from scratch (and the previously discarded physics shapes need to be garbage collected). When toggling collision or physics often and on many primitives, it's an endless wasteful cycle for both CPU and memory. Thankfully we can manage this better since UE5.0 by calling `SetPhysicsDisabled` on Static and Skeletal Meshes.

{::notice info}
Note: An implementation example is available in Project Orion, which you can browse on GitHub (Direct link). In Orion, the enemy skeletal mesh collision is turned ON only when a projectile is nearby.

<IMAGE OF FAR FAR WEST ENEMIES GETTING HIT>

## Faster Skeletal Mesh Collision Toggling
A powerful optimization for your enemies is to more strictly manage active collision and physics data on the Skeletal Mesh primitive shapes. For example, in Far Far West, we turn off all Skeletal Mesh collision primitives (the capsule remains active) unless there is a player owned projectile in flight that might hit the enemy. You can toggle this on Skeletal Meshes through `SkelMeshComponent->SetAllBodiesBelowPhysicsDisabled(..)`. If you supply NAME_None as the bone, it's applied on ALL bones. This function calls `SetPhysicsDisabled` internally on each `BodyInstance`.

To further optimize the GameThread collision updates, consider setting `KinematicBonesUpdateType = EKinematicBonesUpdateToPhysics::SkipAllBones` while disabling collision to further avoid overhead of pushing data around that won't be used. Don't forget to set is back to `EKinematicBonesUpdateToPhysics::SkipSimulatingBones`.

## Faster Static Mesh Collision Toggling
For Static Meshes you call `SetPhysicsDisabled()` on the Component's `BodyInstance` (the object holding collision data). For example: `MeshComp->BodyInstance->SetPhysicsDisabled(..)`.

## Even Finer-grained Control over Shapes
Voithos talked about a [Faster Chaos Collision Toggle](https://voithos.io/articles/fast-chaos-collision-toggling/) some time ago and was the original inspiration for optimizing this in Far Far West. His approach is still valid for even finer grained control over what to disable and how. From my understanding it keeps the shapes in the acceleration structures, which does make add/remove even faster, but may keep some cost for dynamic objects while disabled. I have opted to stick with the built-in `SetPhysicsDisabled` as it does exactly what we need with the collision turned OFF most of the time.
## What are the gains?
<relative numbers between FFW original and new>
<less GC generated>

## Verifying in Chaos Visual Debugger
Once again, Chaos Visual Debugger (CVD) is super powerful tool to visualize what is going on with the collision and physics data around the player.

<SCREENSHOT OF CVD with enemy>
<show the toggle for disabled particles>

One particular bug I solved using CVD was that collision stayed behind in the original location and could still be queried by using Voithos's proposed fast collision toggle. You could see it remain at the disabled location and could still be hit by shooting in that area, which is of course a huge issue for our use case of disabling collision on the enemies.

## References
- [Fast Chaos Collision Toggling](https://voithos.io/articles/fast-chaos-collision-toggling/) The original inspiration, which this article attempts to improve on by using built-in functionality.