// The Android app: a Trusted Web Activity that opens the site full screen in the phone's browser
// (docs/architecture.md § 1). `npm run build:android` builds it, with the version it's given.
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "partydita"
include(":app")
