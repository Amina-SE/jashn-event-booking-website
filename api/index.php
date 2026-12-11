<?php
require_once __DIR__ . '/db.php';
session_start();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out($data, int $status=200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
function body(): array { $v=json_decode(file_get_contents('php://input'),true); return is_array($v)?$v:$_POST; }
function user_id(): int { return (int)($_SESSION['user_id'] ?? 0); }
function need_user(): int { $id=user_id(); if(!$id) out(['ok'=>false,'message'=>'Please log in first.'],401); return $id; }
function profile(PDO $pdo,int $id): array { $s=$pdo->prepare("SELECT id,name,email,phone,city,(password_hash IS NOT NULL AND password_hash<>'') AS hasPassword FROM users WHERE id=?");$s->execute([$id]);$r=$s->fetch(); if(!$r) return []; $r['hasPassword']=(bool)$r['hasPassword']; return $r; }
function sync_guests(PDO $pdo,string $code,array $payload): void {
  $pdo->prepare('DELETE FROM guests WHERE booking_code=?')->execute([$code]);
  foreach(($payload['guestList']??[]) as $g){
    $num=(int)($g['id']??0); if($num<1) continue;
    $token=$code.'-'.$num;
    $q=$pdo->prepare('INSERT INTO guests(booking_code,guest_number,name,guest_group,party_size,rsvp,invite_cancelled,invite_token) VALUES(?,?,?,?,?,?,?,?)');
    $q->execute([$code,$num,substr((string)($g['name']??'Guest'),0,140),substr((string)($g['group']??''),0,100),max(1,(int)($g['size']??1)),in_array(($g['rsvp']??'pending'),['pending','going','maybe','declined'])?$g['rsvp']:'pending',!empty($g['cancelled'])?1:0,$token]);
  }
}
try {
 $pdo=db(); $a=$_GET['action']??''; $in=body();
 switch($a){
  case 'bootstrap':
    $uid=user_id(); $u=$uid?profile($pdo,$uid):null; $bookings=[]; $cards=[];
    if($uid){$q=$pdo->prepare('SELECT payload FROM bookings WHERE user_id=? ORDER BY created_at DESC');$q->execute([$uid]);foreach($q as $r){$v=json_decode($r['payload'],true);if($v)$bookings[]=$v;}
      $q=$pdo->prepare('SELECT id,brand,last4,holder,expiry,tone,verified,is_default AS isDefault FROM cards WHERE user_id=? ORDER BY id');$q->execute([$uid]);$cards=$q->fetchAll();foreach($cards as &$c){$c['id']=(int)$c['id'];$c['verified']=(bool)$c['verified'];$c['isDefault']=(bool)$c['isDefault'];}unset($c); if($u)$u['cards']=$cards;
    }
    $invite=trim($_GET['invite']??'');
    if($invite!==''){$q=$pdo->prepare('SELECT b.payload FROM bookings b JOIN guests g ON g.booking_code=b.booking_code WHERE g.invite_token=?');$q->execute([$invite]);$r=$q->fetch();if($r){$v=json_decode($r['payload'],true);if($v)$bookings=[$v];}}
    $venues=$pdo->query('SELECT * FROM venues ORDER BY id')->fetchAll();
    foreach($venues as &$v){$v['id']=(int)$v['id'];$v['capacity']=(int)$v['capacity'];$v['minGuests']=(int)$v['min_guests'];$v['basePrice']=(float)$v['base_price'];$v['weekendPercent']=(float)$v['weekend_percent'];$v['reviewCount']=(int)$v['review_count'];unset($v['min_guests'],$v['base_price'],$v['weekend_percent'],$v['review_count']);$q=$pdo->prepare('SELECT id,name,price,image_path AS img,description AS `desc` FROM venue_setups WHERE venue_id=?');$q->execute([$v['id']]);$v['setups']=$q->fetchAll();foreach($v['setups'] as &$s){$s['id']=(int)$s['id'];$s['price']=(float)$s['price'];}unset($s);$q=$pdo->prepare('SELECT event_slug FROM venue_events WHERE venue_id=?');$q->execute([$v['id']]);$v['events']=array_column($q->fetchAll(),'event_slug');}
    out(['ok'=>true,'user'=>$u,'bookings'=>$bookings,'venues'=>$venues]);
  case 'login':
    $email=strtolower(trim($in['email']??''));$password=(string)($in['password']??'');
    $q=$pdo->prepare('SELECT id,password_hash FROM users WHERE email=?');$q->execute([$email]);$r=$q->fetch();
    // The unchanged front-end computes its existing demoHash before sending it; the server stores a PHP password_hash of that value.
    if(!$r || !password_verify($password,$r['password_hash'])) out(['ok'=>false,'message'=>'Email or password is incorrect.'],401);
    session_regenerate_id(true);$_SESSION['user_id']=(int)$r['id'];out(['ok'=>true,'user'=>profile($pdo,(int)$r['id'])]);
  case 'register':
  case 'save_profile':
    $uid=user_id();$name=trim($in['name']??'');$email=strtolower(trim($in['email']??''));$phone=trim($in['phone']??'');$city=trim($in['city']??'');
    if($name===''||!filter_var($email,FILTER_VALIDATE_EMAIL))out(['ok'=>false,'message'=>'Name and a valid email are required.'],422);
    if(!$uid){$secret=(string)($in['passwordHash']??'');if($secret==='')out(['ok'=>false,'message'=>'A password is required when creating an account.'],422);$q=$pdo->prepare('INSERT INTO users(name,email,phone,city,password_hash) VALUES(?,?,?,?,?)');try{$q->execute([$name,$email,$phone,$city,password_hash($secret,PASSWORD_DEFAULT)]);}catch(PDOException $e){out(['ok'=>false,'message'=>'This email is already registered.'],409);}$uid=(int)$pdo->lastInsertId();session_regenerate_id(true);$_SESSION['user_id']=$uid;}
    else {$q=$pdo->prepare('UPDATE users SET name=?,email=?,phone=?,city=? WHERE id=?');try{$q->execute([$name,$email,$phone,$city,$uid]);}catch(PDOException $e){out(['ok'=>false,'message'=>'That email is already used by another account.'],409);} if(!empty($in['passwordHash'])){$q=$pdo->prepare('UPDATE users SET password_hash=? WHERE id=?');$q->execute([password_hash((string)$in['passwordHash'],PASSWORD_DEFAULT),$uid]);}}
    if(isset($in['cards'])&&is_array($in['cards'])){ $pdo->prepare('DELETE FROM cards WHERE user_id=?')->execute([$uid]);foreach($in['cards'] as $c){if(empty($c['last4']))continue;$q=$pdo->prepare('INSERT INTO cards(user_id,brand,last4,holder,expiry,tone,verified,is_default) VALUES(?,?,?,?,?,?,?,?)');$q->execute([$uid,$c['brand']??'CARD',substr((string)$c['last4'],-4),$c['holder']??$name,$c['expiry']??'',$c['tone']??'maroon',!empty($c['verified'])?1:0,!empty($c['isDefault'])||!empty($c['is_default'])?1:0]);}}
    out(['ok'=>true,'user'=>profile($pdo,$uid)]);
  case 'verify_password':
    // Lets the profile page check the current password without the hash ever leaving the server
    $uid=need_user();$q=$pdo->prepare('SELECT password_hash FROM users WHERE id=?');$q->execute([$uid]);$r=$q->fetch();
    out(['ok'=>true,'valid'=>$r && password_verify((string)($in['password']??''),$r['password_hash'])]);
  case 'logout': $_SESSION=[];session_destroy();out(['ok'=>true]);
  case 'save_bookings':
    $uid=need_user();$list=$in['bookings']??[];if(!is_array($list))out(['ok'=>false,'message'=>'Invalid booking list.'],422);
    foreach($list as $b){if(!is_array($b)||empty($b['id']))continue;$code=(string)$b['id'];$q=$pdo->prepare('SELECT id,paid FROM bookings WHERE booking_code=? AND user_id=?');$q->execute([$code,$uid]);$old=$q->fetch();
      $venue=(int)($b['venueId']??0);$date=$b['date']??'';$slot=$b['slot']??'dinner';$event=$b['event']??'mehndi';$total=(float)($b['total']??0);$paid=(float)($b['paid']??0);
      $check=$pdo->prepare("SELECT booking_code FROM bookings WHERE venue_id=? AND event_date=? AND slot=? AND status NOT IN ('cancelled','expired') AND booking_code<>? LIMIT 1");
      $check->execute([$venue,$date,$slot,$code]);
      if($check->fetch()) out(['ok'=>false,'message'=>'This venue time slot has just been booked. Please choose another date or slot.'],409);
      if(!$old){$q=$pdo->prepare('INSERT INTO bookings(booking_code,user_id,venue_id,event_slug,event_date,slot,status,total,paid,payload) VALUES(?,?,?,?,?,?,?,?,?,?)');$q->execute([$code,$uid,$venue,$event,$date,$slot,$b['status']??'pending',$total,$paid,json_encode($b)]);}
      else {$q=$pdo->prepare('UPDATE bookings SET venue_id=?,event_slug=?,event_date=?,slot=?,status=?,total=?,paid=?,payload=? WHERE booking_code=? AND user_id=?');$q->execute([$venue,$event,$date,$slot,$b['status']??'pending',$total,$paid,json_encode($b),$code,$uid]);if($paid>(float)$old['paid']){$logs=$b['log']??[];$last=$logs?end($logs):[];$note=(string)($last['note']??'');$brand=null;$last4=null;if(preg_match('/([A-Z0-9]+) ending (\d{4})/i',$note,$m)){$brand=$m[1];$last4=$m[2];}$q=$pdo->prepare('INSERT INTO payments(booking_code,user_id,amount,payment_method,card_brand,card_last4,status) VALUES(?,?,?,\'demo-card\',?,?,\'recorded\')');$q->execute([$code,$uid,$paid-(float)$old['paid'],$brand,$last4]);}}
      sync_guests($pdo,$code,$b);
    }
    out(['ok'=>true]);
  case 'delete_booking':
    $uid=need_user();$code=(string)($in['id']??'');$pdo->prepare('DELETE FROM bookings WHERE booking_code=? AND user_id=?')->execute([$code,$uid]);out(['ok'=>true]);
  case 'guest_reply':
    $code=(string)($in['invite']??'');$reply=$in['reply']??'';if(!in_array($reply,['going','maybe','declined']))out(['ok'=>false,'message'=>'Invalid RSVP choice.'],422);
    $q=$pdo->prepare('SELECT booking_code FROM guests WHERE invite_token=?');$q->execute([$code]);if(!$q->fetch())out(['ok'=>false,'message'=>'Invitation not found.'],404);
    $pdo->prepare('UPDATE guests SET rsvp=?,replied_at=NOW() WHERE invite_token=? AND invite_cancelled=0')->execute([$reply,$code]);
    $q=$pdo->prepare('SELECT b.payload FROM bookings b JOIN guests g ON g.booking_code=b.booking_code WHERE g.invite_token=?');$q->execute([$code]);$r=$q->fetch();if($r){$b=json_decode($r['payload'],true);$n=(int)substr(strrchr($code,'-'),1);foreach(($b['guestList']??[]) as &$g){if((int)$g['id']===$n){$g['rsvp']=$reply;$g['repliedAt']=date('c');}}unset($g);$pdo->prepare('UPDATE bookings SET payload=? WHERE booking_code=?')->execute([json_encode($b),$b['id']]);}
    out(['ok'=>true]);
  case 'save_cards':
    $uid=need_user();$cards=$in['cards']??[];$pdo->prepare('DELETE FROM cards WHERE user_id=?')->execute([$uid]);foreach($cards as $c){if(empty($c['last4']))continue;$q=$pdo->prepare('INSERT INTO cards(user_id,brand,last4,holder,expiry,tone,verified,is_default) VALUES(?,?,?,?,?,?,?,?)');$q->execute([$uid,$c['brand']??'CARD',substr((string)$c['last4'],-4),$c['holder']??'', $c['expiry']??'', $c['tone']??'maroon',!empty($c['verified'])?1:0,!empty($c['isDefault'])?1:0]);}out(['ok'=>true]);
  case 'availability':
    $venue=(int)($in['venueId']??0);$date=$in['date']??'';$q=$pdo->prepare("SELECT slot FROM bookings WHERE venue_id=? AND event_date=? AND status NOT IN ('cancelled','expired')");$q->execute([$venue,$date]);out(['ok'=>true,'taken'=>array_column($q->fetchAll(),'slot')]);
  default: out(['ok'=>false,'message'=>'Unknown API action.'],404);
 }
} catch(Throwable $e){out(['ok'=>false,'message'=>APP_DEBUG?$e->getMessage():'Server error.'],500);}
