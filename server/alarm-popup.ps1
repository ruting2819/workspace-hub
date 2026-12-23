param(
  [string]$TitleB64 = '',
  [string]$MessageB64 = '',
  [int]$IntervalMinutes = 45,
  [string]$PlaySound = 'true',
  [int]$SnoozeCount = 0
)

$ErrorActionPreference = 'Stop'

function Decode-Utf8B64([string]$b64, [string]$fallbackB64) {
  $src = if ($b64) { $b64 } else { $fallbackB64 }
  try {
    return [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($src))
  } catch {
    return [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($fallbackB64))
  }
}

# Pure ASCII script body using UTF-8 Base64 literals to guarantee zero mojibake on Windows PowerShell 5.1
$defaultTitleB64 = '56a75bqn5LyR5oGv5o+Q6YaS'
$defaultMsgB64   = '6K+l6LW36Lqr5rS75Yqo44CB5Zad5rC044CB6L+c55y6IDIg5YiG6ZKf5ZWm77yB'
$lblDone         = Decode-Utf8B64 '' '4pyFIOW3sui1t+i6q+S8keaBr++8iOmHjeaWsOiuoeaXtu+8iQ=='
$lblSnooze5      = Decode-Utf8B64 '' '4o+wIOW7tuWQjiA1IOWIhumSnw=='
$lblSnooze10     = Decode-Utf8B64 '' '4o+wIOW7tuWQjiAxMCDliIbpkp8='
$lblSubPrefix    = Decode-Utf8B64 '' '5bey5LiT5rOoIA=='
$lblSubUnit      = Decode-Utf8B64 '' 'IOWIhumSnw=='
$lblTag          = Decode-Utf8B64 '' 'V09SS1NQQUNFIEhVQiDCtyBBTEFSTQ=='

$TitleText = Decode-Utf8B64 $TitleB64 $defaultTitleB64
$MsgText   = Decode-Utf8B64 $MessageB64 $defaultMsgB64
$NowStr    = (Get-Date).ToString('HH:mm')
$SubText   = "$NowStr  |  $lblSubPrefix$IntervalMinutes$lblSubUnit"
if ($SnoozeCount -gt 0) {
  $SubText = "$SubText  |  SNOOZE x$SnoozeCount"
}

# Progressive visual escalation by snooze count (bigger + deeper red each snooze)
$lvl = [Math]::Min(4, [Math]::Max(0, $SnoozeCount))
$palettes = @(
  @{ W = 448; Bg = '#171b26'; Border = '#818cf8'; BThick = 1.5; BadgeBg = '#2a314d'; BadgeFg = '#a5b4fc'; DoneBg = '#818cf8'; DoneFg = '#0f121a'; TitleSz = 20; MsgSz = 14;   DoneH = 40; Pad = '22,18,22,20' },
  @{ W = 510; Bg = '#261812'; Border = '#f97316'; BThick = 2.2; BadgeBg = '#4a2511'; BadgeFg = '#fdba74'; DoneBg = '#f97316'; DoneFg = '#ffffff'; TitleSz = 22; MsgSz = 15;   DoneH = 44; Pad = '26,20,26,22' },
  @{ W = 580; Bg = '#2d1215'; Border = '#ef4444'; BThick = 3.0; BadgeBg = '#5c191e'; BadgeFg = '#fca5a5'; DoneBg = '#ef4444'; DoneFg = '#ffffff'; TitleSz = 25; MsgSz = 16.5; DoneH = 48; Pad = '30,24,30,26' },
  @{ W = 660; Bg = '#3b0d11'; Border = '#dc2626'; BThick = 4.0; BadgeBg = '#7f1d1d'; BadgeFg = '#fecaca'; DoneBg = '#dc2626'; DoneFg = '#ffffff'; TitleSz = 28; MsgSz = 18;   DoneH = 52; Pad = '34,26,34,28' },
  @{ W = 750; Bg = '#450a0a'; Border = '#ff2a2a'; BThick = 5.0; BadgeBg = '#991b1b'; BadgeFg = '#ffffff'; DoneBg = '#ff2a2a'; DoneFg = '#ffffff'; TitleSz = 32; MsgSz = 20;   DoneH = 58; Pad = '38,30,38,32' }
)
$p = $palettes[$lvl]

Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

$xaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        Topmost="True"
        ShowInTaskbar="True"
        WindowStartupLocation="CenterScreen"
        SizeToContent="Height"
        Width="$($p.W)"
        ResizeMode="NoResize">
  <Border CornerRadius="16"
          Background="$($p.Bg)"
          BorderBrush="$($p.Border)"
          BorderThickness="$($p.BThick)"
          Margin="14"
          Padding="$($p.Pad)">
    <Border.Effect>
      <DropShadowEffect BlurRadius="22" ShadowDepth="6" Opacity="0.55" Color="#000000"/>
    </Border.Effect>
    <StackPanel>
      <Grid Name="DragBar" Background="Transparent" Margin="0,0,0,10">
        <Grid.ColumnDefinitions>
          <ColumnDefinition Width="*"/>
          <ColumnDefinition Width="Auto"/>
        </Grid.ColumnDefinitions>
        <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
          <Border Background="$($p.BadgeBg)" CornerRadius="99" Padding="9,3" Margin="0,0,8,0">
            <TextBlock Name="BadgeText" FontSize="10" FontWeight="Bold" Foreground="$($p.BadgeFg)"/>
          </Border>
          <TextBlock Name="SubTextBlock" FontSize="11.5" Foreground="#9aa7bf" VerticalAlignment="Center"/>
        </StackPanel>
        <Button Name="CloseBtn"
                Grid.Column="1"
                Content="X"
                Width="26"
                Height="26"
                FontSize="11"
                FontWeight="Bold"
                Foreground="#9aa7bf"
                Background="Transparent"
                BorderThickness="0"
                Cursor="Hand"/>
      </Grid>

      <TextBlock Name="TitleBlock"
                 FontSize="$($p.TitleSz)"
                 FontWeight="Bold"
                 Foreground="#e6eaf2"
                 TextWrapping="Wrap"
                 Margin="0,2,0,8"/>

      <TextBlock Name="MsgBlock"
                 FontSize="$($p.MsgSz)"
                 Foreground="#cbd5e1"
                 TextWrapping="Wrap"
                 LineHeight="26"
                 Margin="0,0,0,18"/>

      <Button Name="DoneBtn"
              Height="$($p.DoneH)"
              Margin="0,0,0,10"
              Background="$($p.DoneBg)"
              Foreground="$($p.DoneFg)"
              FontSize="13.5"
              FontWeight="Bold"
              BorderThickness="0"
              Cursor="Hand">
        <Button.Template>
          <ControlTemplate TargetType="Button">
            <Border Background="{TemplateBinding Background}" CornerRadius="9">
              <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Border>
          </ControlTemplate>
        </Button.Template>
      </Button>

      <Grid>
        <Grid.ColumnDefinitions>
          <ColumnDefinition Width="*"/>
          <ColumnDefinition Width="10"/>
          <ColumnDefinition Width="*"/>
        </Grid.ColumnDefinitions>
        <Button Name="Snooze5Btn"
                Grid.Column="0"
                Height="34"
                Background="#202636"
                Foreground="#e6eaf2"
                BorderBrush="#334155"
                BorderThickness="1"
                FontSize="12.5"
                Cursor="Hand">
          <Button.Template>
            <ControlTemplate TargetType="Button">
              <Border Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="8">
                <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
              </Border>
            </ControlTemplate>
          </Button.Template>
        </Button>
        <Button Name="Snooze10Btn"
                Grid.Column="2"
                Height="34"
                Background="#202636"
                Foreground="#e6eaf2"
                BorderBrush="#334155"
                BorderThickness="1"
                FontSize="12.5"
                Cursor="Hand">
          <Button.Template>
            <ControlTemplate TargetType="Button">
              <Border Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="8">
                <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
              </Border>
            </ControlTemplate>
          </Button.Template>
        </Button>
      </Grid>
    </StackPanel>
  </Border>
</Window>
"@

$reader = New-Object System.Xml.XmlNodeReader ([xml]$xaml)
$window = [Windows.Markup.XamlReader]::Load($reader)

$badgeBlock  = $window.FindName('BadgeText')
$subBlock    = $window.FindName('SubTextBlock')
$titleBlock  = $window.FindName('TitleBlock')
$msgBlock    = $window.FindName('MsgBlock')
$doneBtn     = $window.FindName('DoneBtn')
$snooze5Btn  = $window.FindName('Snooze5Btn')
$snooze10Btn = $window.FindName('Snooze10Btn')
$closeBtn    = $window.FindName('CloseBtn')
$dragBar     = $window.FindName('DragBar')

$badgeBlock.Text  = $lblTag
$subBlock.Text    = $SubText
$titleBlock.Text  = $TitleText
$msgBlock.Text    = $MsgText
$doneBtn.Content     = $lblDone
$snooze5Btn.Content  = $lblSnooze5
$snooze10Btn.Content = $lblSnooze10

$script:resultAction = 'ACTION:DISMISS'

$dragBar.Add_MouseLeftButtonDown({
  $window.DragMove()
})

$doneBtn.Add_Click({
  $script:resultAction = 'ACTION:DONE'
  $window.Close()
})

$snooze5Btn.Add_Click({
  $script:resultAction = 'ACTION:SNOOZE_5'
  $window.Close()
})

$snooze10Btn.Add_Click({
  $script:resultAction = 'ACTION:SNOOZE_10'
  $window.Close()
})

$closeBtn.Add_Click({
  $script:resultAction = 'ACTION:DISMISS'
  $window.Close()
})

$autoCloseTimer = New-Object System.Windows.Threading.DispatcherTimer
$autoCloseTimer.Interval = [TimeSpan]::FromMinutes(10)
$autoCloseTimer.Add_Tick({
  $script:resultAction = 'ACTION:TIMEOUT'
  $autoCloseTimer.Stop()
  $window.Close()
})

$window.Add_Loaded({
  $window.Activate() | Out-Null
  $autoCloseTimer.Start()
  if ($PlaySound -eq 'true') {
    try {
      [System.Media.SystemSounds]::Asterisk.Play()
    } catch {}
  }
})

$window.Add_Closed({
  $autoCloseTimer.Stop()
})

$null = $window.ShowDialog()
Write-Output $script:resultAction
