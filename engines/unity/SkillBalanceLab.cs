using System;
using UnityEngine;
#if UNITY_EDITOR
using UnityEditor;
using System.IO;
#endif

[CreateAssetMenu(menuName = "SkillBalance/Lab")]
public class SkillBalanceLab : ScriptableObject
{
    [Serializable] public class Skill {
        public string name;
        public double damage, mana, critPct, critMult, growthPct, ampPct;
        public int cooldownMs, lockMs, targets, hits, intervalMs, delayMs, ampMs;
    }
    [Serializable] public class Scenario {
        public string name;
        public double mana, regen, reductionPct;
        public int durationMs, targets;
    }
    [Serializable] public class Rotation {
        public string name;
        public string[] priority;
    }
    [Serializable] public class Lab {
        public int version, rank;
        public double thresholdPct;
        public Scenario[] scenarios;
        public Skill[] skills;
        public Rotation[] rotations;
    }

    public Lab data;
    public string ToJson() => JsonUtility.ToJson(data, true);

    public static Lab Parse(string json) {
        Lab lab = JsonUtility.FromJson<Lab>(json);
        if (lab == null || lab.version != 1 || lab.skills == null || lab.skills.Length == 0 ||
            lab.scenarios == null || lab.scenarios.Length == 0 || lab.rotations == null)
            throw new ArgumentException("Expected a v1 SkillBalance Lab input");
        return lab;
    }

#if UNITY_EDITOR
    [MenuItem("Tools/SkillBalance/Import JSON as new asset")]
    public static void Import() {
        string path = EditorUtility.OpenFilePanel("Select validated lab", "", "json");
        if (path.Length == 0) return;
        Lab parsed = Parse(File.ReadAllText(path));
        var asset = CreateInstance<SkillBalanceLab>();
        asset.data = parsed;
        AssetDatabase.CreateAsset(asset, AssetDatabase.GenerateUniqueAssetPath("Assets/SkillBalance.asset"));
        AssetDatabase.SaveAssets();
        Selection.activeObject = asset;
    }
    [MenuItem("Tools/SkillBalance/Export selected lab")]
    public static void Export() {
        var asset = Selection.activeObject as SkillBalanceLab;
        if (!asset) throw new ArgumentException("Select a SkillBalanceLab asset");
        string path = EditorUtility.SaveFilePanel("Export lab", "", "lab", "json");
        if (path.Length > 0) File.WriteAllText(path, asset.ToJson());
    }
#endif
}
