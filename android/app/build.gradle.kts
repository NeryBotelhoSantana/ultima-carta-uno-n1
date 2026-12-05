plugins {
    id("com.android.application") version "8.13.2"
}

android {
    namespace = "br.com.nerybotelho.ultimacarta"
    compileSdk = 35

    defaultConfig {
        applicationId = "br.com.nerybotelho.ultimacarta"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "2.0.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
}

val bundleGame by tasks.registering(Sync::class) {
    from(rootProject.layout.projectDirectory.dir("../public"))
    into(layout.buildDirectory.dir("generated/gameAssets"))
}

android.sourceSets.getByName("main").assets.srcDir(bundleGame)
tasks.named("preBuild") { dependsOn(bundleGame) }
