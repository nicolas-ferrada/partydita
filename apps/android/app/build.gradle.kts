// The app that opens the site: two flavors, each its own app on the phone, opening its own build's
// site, which vouches for it (tools/android/assetLinks.ts).
plugins {
    id("com.android.application")
}

android {
    namespace = "com.partydita.app"
    compileSdk = 36

    defaultConfig {
        minSdk = 24
        targetSdk = 36
        // From `npm run build:android`, which reads them off the client's version
        // (tools/android/version.ts): Play needs the code to grow with every upload.
        versionName = providers.gradleProperty("partydita.versionName").getOrElse("0.0.0")
        versionCode = providers.gradleProperty("partydita.versionCode").getOrElse("1").toInt()
    }

    signingConfigs {
        // Google Play's upload key, from the environment only: neither the file nor its password
        // is ever in the repo. Play signs what players install again, with its own key.
        create("upload") {
            System.getenv("PARTYDITA_UPLOAD_KEYSTORE")?.let { storeFile = file(it) }
            storePassword = System.getenv("PARTYDITA_UPLOAD_KEY_PASSWORD")
            keyAlias = "upload"
            keyPassword = System.getenv("PARTYDITA_UPLOAD_KEY_PASSWORD")
        }
    }

    flavorDimensions += "site"
    productFlavors {
        // The test build's site, installed beside the store's app.
        create("dev") {
            dimension = "site"
            applicationId = "com.partydita.app.dev"
            manifestPlaceholders["host"] = "dev.partydita.com"
        }
        // Production's site: the app on Google Play.
        create("store") {
            dimension = "site"
            applicationId = "com.partydita.app"
            manifestPlaceholders["host"] = "partydita.com"
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("upload")
        }
    }
}

// Two builds only: the dev app signed with the machine's debug key, which the test build's site
// names, and the store's signed with the upload key. The others would open a site that doesn't
// vouch for them, with the browser's bar.
androidComponents {
    beforeVariants { variant ->
        variant.enable = variant.name == "devDebug" || variant.name == "storeRelease"
    }
}

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0")
}
