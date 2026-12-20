#pragma once

#include "CoreMinimal.h"
#include "Engine/DataTable.h"
#include "SkillBalanceRow.generated.h"

USTRUCT(BlueprintType)
struct FSkillBalanceRow : public FTableRowBase
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    FString SkillName;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double Damage = 100;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    int32 CooldownMs = 1000;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    int32 LockMs = 250;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double Mana = 0;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    int32 Targets = 1;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    int32 Hits = 1;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    int32 IntervalMs = 0;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    int32 DelayMs = 0;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double CritPct = 0;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double CritMult = 2;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double GrowthPct = 0;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    double AmpPct = 0;
    UPROPERTY(EditAnywhere, BlueprintReadWrite)
    int32 AmpMs = 0;
};
