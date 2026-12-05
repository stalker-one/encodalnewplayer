plugins {
    id("com.android.application")
}

android {
    namespace = "com.stalkerone.encodalnewplayer"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.stalkerone.encodalnewplayer"
        minSdk = 24
        targetSdk = 36
        val ciBuildNumber = (project.findProperty("appVersionCode") as? String)?.toIntOrNull() ?: 1
        versionCode = ciBuildNumber
        versionName = "1.0.6"
    }

    signingConfigs {
        getByName("debug") {
            storeFile = file("${rootDir}/debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
        debug {
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
}

dependencies {
    implementation("androidx.activity:activity:1.10.1")
    implementation("androidx.core:core:1.18.0")
    implementation("androidx.media3:media3-exoplayer:1.6.1")
    implementation("androidx.media3:media3-exoplayer-hls:1.6.1")
    implementation("androidx.media3:media3-exoplayer-dash:1.6.1")
    implementation("androidx.media3:media3-exoplayer-smoothstreaming:1.6.1")
    implementation("androidx.media3:media3-exoplayer-rtsp:1.6.1")
    implementation("androidx.media3:media3-ui:1.6.1")
}
