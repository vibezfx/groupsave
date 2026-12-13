package ng.groupsave.app;

import android.Manifest;
import android.content.ContentProviderOperation;
import android.database.Cursor;
import android.provider.ContactsContract;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import android.provider.ContactsContract.CommonDataKinds.StructuredName;
import android.provider.ContactsContract.Data;
import android.provider.ContactsContract.RawContacts;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import org.json.JSONObject;
import java.util.*;

@CapacitorPlugin(name="GroupPhonebook", permissions={
  @Permission(alias="read",strings={Manifest.permission.READ_CONTACTS}),
  @Permission(alias="write",strings={Manifest.permission.WRITE_CONTACTS})
})
public class PhonebookPlugin extends Plugin {
  private boolean has(String name){return getPermissionState(name)==PermissionState.GRANTED;}
  @PluginMethod public void compare(PluginCall call){
    if(!has("read")) requestPermissionForAlias("read",call,"readResult"); else readResult(call);
  }
  @PermissionCallback private void readResult(PluginCall call){
    if(!has("read")){call.reject("Contact access declined. Use a file instead.");return;}
    getBridge().execute(()->{
      try{
        JSArray numbers=new JSArray();
        for(String n:existing())numbers.put(n);
        JSObject data=new JSObject();data.put("numbers",numbers);call.resolve(data);
      }catch(Exception e){call.reject("Unable to compare contacts.");}
    });
  }
  private Set<String> existing(){
    Set<String> result=new HashSet<>();
    try(Cursor c=getContext().getContentResolver().query(Phone.CONTENT_URI,new String[]{Phone.NUMBER,Phone.NORMALIZED_NUMBER},null,null,null)){
      if(c==null)throw new IllegalStateException();
      while(c.moveToNext())for(int i=0;i<2;i++){
        if(c.isNull(i))continue;
        String n=c.getString(i).replaceAll("[^0-9]","").replaceFirst("^00","").replaceFirst("^0(?=[0-9]{10}$)","234");
        if(n.matches("[1-9][0-9]{7,14}"))result.add("+"+n);
      }
    }
    return result;
  }
  @PluginMethod public void prepare(PluginCall call){
    if(!has("read")||!has("write"))requestPermissionForAliases(new String[]{"read","write"},call,"ready");else ready(call);
  }
  @PermissionCallback private void ready(PluginCall call){
    if(has("read")&&has("write"))call.resolve();else call.reject("Allow contact access to save directly.");
  }
  @PluginMethod public void save(PluginCall call){
    if(!has("read")||!has("write")){call.reject("Contact permission required.");return;}
    getBridge().execute(()->{
      int saved=0;
      try{
        JSArray people=call.getArray("people");Set<String> known=existing();
        for(int i=0;i<people.length();i++){
          JSONObject p=people.getJSONObject(i);
          String number=p.getString("phone");
          if(!number.matches("[+][1-9][0-9]{7,14}")||!known.add(number))continue;
          ArrayList<ContentProviderOperation> ops=new ArrayList<>();
          ops.add(ContentProviderOperation.newInsert(RawContacts.CONTENT_URI).withValue(RawContacts.ACCOUNT_NAME,null).withValue(RawContacts.ACCOUNT_TYPE,null).build());
          ops.add(ContentProviderOperation.newInsert(Data.CONTENT_URI).withValueBackReference(Data.RAW_CONTACT_ID,0).withValue(Data.MIMETYPE,StructuredName.CONTENT_ITEM_TYPE).withValue(StructuredName.DISPLAY_NAME,p.getString("name")).build());
          ops.add(ContentProviderOperation.newInsert(Data.CONTENT_URI).withValueBackReference(Data.RAW_CONTACT_ID,0).withValue(Data.MIMETYPE,Phone.CONTENT_ITEM_TYPE).withValue(Phone.NUMBER,number).withValue(Phone.TYPE,Phone.TYPE_MOBILE).build());
          getContext().getContentResolver().applyBatch(ContactsContract.AUTHORITY,ops);
          saved++;
        }
        JSObject result=new JSObject();result.put("saved",saved);call.resolve(result);
      }catch(Exception e){call.reject("Saved "+saved+" contacts. Retry to finish without adding duplicates.");}
    });
  }
}
