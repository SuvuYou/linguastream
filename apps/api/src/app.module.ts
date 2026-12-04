import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { CapturesModule } from "./captures/captures.module";
import { DefinitionModule } from "./definition/definition.module";
import { ExtensionModule } from "./extension/extension.module";
import { HealthController } from "./health/health.controller";
import { GrammarModule } from "./grammar/grammar.module";
import { HttpModule } from "./http/http.module";
import { ListsModule } from "./lists/lists.module";
import { NotebookModule } from "./notebook/notebook.module";
import { PlacementModule } from "./placement/placement.module";
import { PreferencesModule } from "./preferences/preferences.module";
import { SearchModule } from "./search/search.module";
import { ProcessingModule } from "./processing/processing.module";
import { ReviewModule } from "./review/review.module";
import { SavedLinesModule } from "./saved-lines/saved-lines.module";
import { UsageModule } from "./usage/usage.module";
import { UsersModule } from "./users/users.module";
import { VideosModule } from "./videos/videos.module";
import { VocabularyModule } from "./vocabulary/vocabulary.module";

@Module({
  imports: [
    AuthModule,
    HttpModule,
    UsersModule,
    DefinitionModule,
    ExtensionModule,
    CapturesModule,
    ProcessingModule,
    VideosModule,
    VocabularyModule,
    ReviewModule,
    UsageModule,
    PreferencesModule,
    PlacementModule,
    SearchModule,
    NotebookModule,
    SavedLinesModule,
    ListsModule,
    GrammarModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
