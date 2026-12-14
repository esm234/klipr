pub mod capture;
pub mod config;
pub mod library;
pub mod recorder;

use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub platform: String,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn app_info_serializes_with_camel_case_keys() {
        let info = AppInfo {
            name: "Klipr".to_string(),
            version: "0.1.0".to_string(),
            platform: "windows".to_string(),
        };

        let json = serde_json::to_value(&info).expect("AppInfo should serialize");
        assert_eq!(json["name"], "Klipr");
        assert_eq!(json["version"], "0.1.0");
        assert_eq!(json["platform"], "windows");
    }
}
