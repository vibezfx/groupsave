package ng.groupsave.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override public void onCreate(Bundle state) {
    registerPlugin(PhonebookPlugin.class);
    super.onCreate(state);
  }
}
