package com.redvern.android;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

public class AboutActivity extends AppCompatActivity {
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_about);
        getWindow().setStatusBarColor(ContextCompat.getColor(this, R.color.redvern_bg));
        getWindow().setNavigationBarColor(ContextCompat.getColor(this, R.color.redvern_bg));

        findViewById(R.id.about_back).setOnClickListener(v -> finish());

        TextView version = findViewById(R.id.about_version);
        version.setText(getString(
                R.string.about_version,
                BuildConfig.VERSION_NAME,
                BuildConfig.VERSION_CODE));

        findViewById(R.id.join_server).setOnClickListener(v -> open(getString(R.string.server_link)));
        findViewById(R.id.flackle_link).setOnClickListener(v -> open(getString(R.string.flackle_link)));
        findViewById(R.id.source_link).setOnClickListener(v -> open(getString(R.string.source_link)));
    }

    private void open(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.external_no_app, Toast.LENGTH_LONG).show();
        }
    }
}
